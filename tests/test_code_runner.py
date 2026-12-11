"""Tests for the Docker-isolated exercise runner.

Unit tests replace the Docker CLI with fakes and never execute learner code.
Real-container tests run only with ACADEMY_TEST_DOCKER=1 (and need the image
prepared by scripts/prepare_python_runner.sh).
"""

import json
import math
import os
import subprocess
import threading
import time

import pytest

from apps.api import code_runner as cr

DOCKER = "/usr/bin/docker-fake"


# ----------------------------------------------------------------------------- fakes
class FakeStdin:
    def __init__(self, proc):
        self.proc = proc
        self.buffer = b""
        self.closed = False

    def write(self, data):
        self.buffer += data

    def close(self):
        if not self.closed:
            self.closed = True
            self.proc._on_stdin_closed(self.buffer)


class FakeProc:
    """Popen stand-in. ``responder(payload_dict)`` returns (stdout, stderr, returncode)
    or None to keep the process running until killed."""

    def __init__(self, responder):
        self.responder = responder
        r_out, self._w_out = os.pipe()
        r_err, self._w_err = os.pipe()
        self.stdout = os.fdopen(r_out, "rb")
        self.stderr = os.fdopen(r_err, "rb")
        self.stdin = FakeStdin(self)
        self.returncode = None
        self.killed = False
        self.payload = None
        self._emitting = False
        self._lock = threading.Lock()

    def _close_writer(self, attr):
        with self._lock:
            fd = getattr(self, attr)
            setattr(self, attr, None)
        if fd is not None:
            os.close(fd)

    def _on_stdin_closed(self, raw):
        self.payload = json.loads(raw)
        outcome = self.responder(self.payload)
        if outcome is None:
            return
        self._emitting = True
        out, err, code = outcome
        threading.Thread(target=self._emit, args=(out, err, code), daemon=True).start()

    def _emit(self, out, err, code):
        for attr, data in (("_w_out", out), ("_w_err", err)):
            fd = getattr(self, attr)
            try:
                view = memoryview(data)
                while view:
                    view = view[os.write(fd, view):]
            except OSError:
                pass  # reader closed its end (output limit)
            self._close_writer(attr)
        if self.returncode is None:
            self.returncode = code

    def poll(self):
        return self.returncode

    stubborn = False  # True: SIGKILL is ignored (simulates a wedged CLI)

    def wait(self, timeout=None):
        if self.returncode is None and timeout is not None:
            time.sleep(timeout)
            raise subprocess.TimeoutExpired("docker", timeout)
        return self.returncode

    def kill(self):
        self.killed = True
        if self.stubborn:
            return
        if not self._emitting:  # an emitter thread owns and closes its fds itself
            self._close_writer("_w_out")
            self._close_writer("_w_err")
        self.returncode = -9


class FakeDocker:
    def __init__(self, responder=None, version_rc=0, image_rc=0, raise_timeout=False):
        self.responder = responder
        self.version_rc = version_rc
        self.image_rc = image_rc
        self.raise_timeout = raise_timeout
        self.cli_calls = []
        self.spawned = []
        self.procs = []
        self.rm_result = None  # None: success; "fail": exit 1; "timeout": TimeoutExpired
        self.stubborn = False

    def run_cli(self, argv, timeout):
        assert isinstance(argv, list) and all(isinstance(a, str) for a in argv)
        assert 0 < timeout <= 10
        self.cli_calls.append((argv, timeout))
        if self.raise_timeout:
            raise subprocess.TimeoutExpired(argv, timeout)
        sub = argv[1]
        if sub == "version":
            return subprocess.CompletedProcess(argv, self.version_rc, b"27.3.1\n", b"")
        if sub == "image":
            return subprocess.CompletedProcess(argv, self.image_rc, b"sha256:abc\n", b"")
        if sub == "inspect":
            return subprocess.CompletedProcess(argv, 0, b"false\n", b"")
        if sub == "rm" and self.rm_result == "fail":
            return subprocess.CompletedProcess(argv, 1, b"", b"Error response from daemon: busy\n")
        if sub == "rm" and self.rm_result == "timeout":
            raise subprocess.TimeoutExpired(argv, timeout)
        return subprocess.CompletedProcess(argv, 0, b"", b"")

    def spawn(self, argv):
        self.spawned.append(argv)
        proc = FakeProc(self.responder)
        proc.stubborn = self.stubborn
        self.procs.append(proc)
        return proc

    def removed(self):
        return [argv[-1] for argv, _ in self.cli_calls if argv[1] == "rm"]


def harness_line(payload, body):
    return (payload["nonce"] + json.dumps(body) + "\n").encode()


def run_values(fn):
    """Responder that simulates a learner whose function is the given host-side callable."""
    def responder(payload):
        cases = [{"ok": True, "value": fn(*args)} for args in payload["cases"]]
        return harness_line(payload, {"phase": "run", "cases": cases, "stdout": "hi\n"}), b"", 0
    return responder


@pytest.fixture
def fake(monkeypatch):
    docker = FakeDocker()
    monkeypatch.setenv(cr.ENABLE_ENV, "1")
    monkeypatch.delenv(cr.IMAGE_ENV, raising=False)
    monkeypatch.setattr(cr, "_docker_binary", lambda: DOCKER)
    monkeypatch.setattr(cr, "_run_cli", docker.run_cli)
    monkeypatch.setattr(cr, "_spawn", docker.spawn)
    cr._reset_status_cache()
    yield docker
    cr._reset_status_cache()


# ----------------------------------------------------------------------------- flags
def test_run_args_enforce_isolation_and_carry_no_learner_data():
    args = cr.build_run_args("academy-runner-0123456789abcdef", cr.DEFAULT_IMAGE)
    for flag in ("--pull=never", "--network=none", "--read-only", "--cap-drop=ALL",
                 "--security-opt=no-new-privileges", "--memory=128m", "--memory-swap=128m",
                 "--cpus=1", "--pids-limit=32", "--ipc=none", "--log-driver=none"):
        assert flag in args
    assert args[args.index("--user") + 1] == "10001:10001"
    assert args[args.index("--entrypoint") + 1] == "python3"
    ulimits = [args[i + 1] for i, a in enumerate(args) if a == "--ulimit"]
    assert {"nofile=64:64", "nproc=32:32", "fsize=1048576:1048576", "core=0:0"} <= set(ulimits)
    tmpfs = args[args.index("--tmpfs") + 1]
    assert tmpfs.startswith("/tmp:") and "size=4m" in tmpfs and "noexec" in tmpfs
    image_at = args.index(cr.DEFAULT_IMAGE)
    assert args[image_at + 1:image_at + 5] == ["-I", "-B", "-c", cr.HARNESS]
    flags_only = args[:image_at]
    for forbidden in ("-v", "--volume", "--mount", "-e", "--env", "--env-file", "--privileged",
                      "-p", "--publish", "--device", "--volumes-from", "--rm", "--pid", "--net=host"):
        assert forbidden not in flags_only
    assert not any(a.startswith(("--volume", "--mount", "--env", "--cap-add", "--network=host")) for a in flags_only)


def test_run_args_reject_bad_names_and_images():
    with pytest.raises(ValueError):
        cr.build_run_args("academy-runner-x; rm -rf /", cr.DEFAULT_IMAGE)
    for image in ("--privileged", "-v/:/host", "python 3", "Python:3", "", "img:tag;ls"):
        with pytest.raises(ValueError):
            cr.build_run_args("academy-runner-0123456789abcdef", image)
    cr.build_run_args("academy-runner-0123456789abcdef", "localhost:5000/team/py:3.11@sha256:" + "a" * 64)


def test_source_travels_over_stdin_not_argv(fake):
    secret_marker = "# marker-" + "z" * 20
    fake.responder = run_values(cr.reference_fk)
    out = cr.run_exercise("fk", "def forward_kinematics(*a):\n    pass\n" + secret_marker)
    assert out["status"] == "passed"
    argv = fake.spawned[0]
    assert argv[0] == DOCKER and not any(secret_marker in a for a in argv)
    assert secret_marker in fake.procs[0].payload["source"]
    assert fake.procs[0].payload["exercise"] == "fk"
    assert "expected" not in json.dumps(fake.procs[0].payload)


def test_cli_env_forwards_only_docker_client_settings(monkeypatch):
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "nope")
    monkeypatch.setenv("DOCKER_HOST", "unix:///var/run/docker.sock")
    env = cr._cli_env()
    assert "AWS_SECRET_ACCESS_KEY" not in env and env["DOCKER_HOST"].startswith("unix://")


# ----------------------------------------------------------------------------- status
def test_disabled_by_default_fails_closed(monkeypatch, fake):
    monkeypatch.delenv(cr.ENABLE_ENV)
    status = cr.runner_status()
    assert status["available"] is False and status["enabled"] is False
    out = cr.run_exercise("fk", "def forward_kinematics(a,b,c,d): return [0,0]")
    assert out["status"] == "unavailable" and out["isolation"] == "docker" and cr.ENABLE_ENV in out["error"]
    assert fake.spawned == [] and fake.cli_calls == []


def test_missing_cli_engine_or_image_is_unavailable(monkeypatch, fake):
    monkeypatch.setattr(cr, "_docker_binary", lambda: None)
    assert "not found" in cr.runner_status()["reason"]
    monkeypatch.setattr(cr, "_docker_binary", lambda: DOCKER)
    cr._reset_status_cache()
    fake.version_rc = 1
    assert cr.runner_status()["reason"] == "Docker engine is not reachable."
    cr._reset_status_cache()
    fake.version_rc, fake.image_rc = 0, 1
    status = cr.runner_status()
    assert status["available"] is False and "not present locally" in status["reason"]
    assert cr.run_exercise("fk", "x = 1")["status"] == "unavailable"
    assert fake.spawned == []


def test_health_check_timeout_is_bounded(fake):
    fake.raise_timeout = True
    status = cr.runner_status()
    assert status["available"] is False and "in time" in status["reason"]
    assert all(timeout == cr.HEALTH_TIMEOUT_S for _, timeout in fake.cli_calls)


def test_invalid_image_env_fails_closed(monkeypatch, fake):
    monkeypatch.setenv(cr.IMAGE_ENV, "--privileged")
    assert cr.runner_status()["available"] is False
    assert fake.cli_calls == []


def test_status_ready_reports_image_and_note(fake):
    status = cr.runner_status()
    assert status["available"] is True and status["engine"] == "27.3.1"
    assert status["image"] == cr.DEFAULT_IMAGE and "not proof" in status["note"]


# ----------------------------------------------------------------------------- input validation
@pytest.mark.parametrize("exercise,source,needle", [
    ("dynamics", "x=1", "Unknown exercise"),
    ("fk", "x" * (cr.MAX_SOURCE_CHARS + 1), "longer than"),
    ("fk", "x=1\x00", "NUL"),
    ("fk", b"x=1", "text"),
])
def test_input_validation_never_spawns(fake, exercise, source, needle):
    out = cr.run_exercise(exercise, source)
    assert out["status"] == "error" and needle in out["error"]
    assert fake.spawned == []


# ----------------------------------------------------------------------------- grading
def test_correct_answers_pass_for_all_exercises(fake):
    for key, fn in (("fk", cr.reference_fk), ("jacobian", cr.reference_jacobian), ("ik", cr.reference_ik)):
        fake.responder = run_values(fn)
        out = cr.run_exercise(key, "...")
        assert out["status"] == "passed", out
        assert len(out["tests"]) == len(cr.EXERCISES[key].cases)
        assert out["stdout"] == "hi\n" and out["isolation"] == "docker" and "error" not in out


def test_wrong_fk_fails_and_hides_hidden_expectations(fake):
    fake.responder = run_values(lambda q1, q2, l1, l2: [l1 * math.cos(q1) + l2 * math.cos(q2), 0.0])
    out = cr.run_exercise("fk", "...")
    assert out["status"] == "failed"
    hidden = [t for t in out["tests"] if "hidden" in t["name"]]
    assert hidden and all(not t["passed"] for t in hidden)
    assert all("expected" not in t["message"] for t in hidden)
    visible_fail = [t for t in out["tests"] if "hidden" not in t["name"] and not t["passed"]]
    assert visible_fail and "expected" in visible_fail[0]["message"]


def test_ik_grading_branches():
    args = (1.2, 0.9, 1.5, 1.0)
    up, down = cr.reference_ik(*args)
    assert cr._grade_ik([up, down], args)[0]
    assert cr._grade_ik([down, [up[0] + 2 * math.pi, up[1] - 2 * math.pi]], args)[0]
    assert not cr._grade_ik([up], args)[0]
    assert not cr._grade_ik([up, up], args)[0]
    assert not cr._grade_ik([up, down, up], args)[0]
    assert not cr._grade_ik([], args)[0]
    assert not cr._grade_ik([[0.0, 0.0], down], args)[0]
    assert cr._grade_ik([], (5.0, 0.0, 1.5, 1.0))[0]
    assert not cr._grade_ik([[0.0, 0.0]], (5.0, 0.0, 1.5, 1.0))[0]
    boundary = (2.5, 0.0, 1.5, 1.0)
    assert cr._grade_ik([[0.0, 0.0]], boundary)[0]
    assert cr._grade_ik([[0.0, 0.0], [0.0, -0.0]], boundary)[0]


def test_reference_ik_roundtrips_through_reference_fk():
    for exercise in ("ik",):
        for case in cr.EXERCISES[exercise].cases:
            x, y, l1, l2 = case.args
            for q1, q2 in cr.reference_ik(x, y, l1, l2):
                assert cr.reference_fk(q1, q2, l1, l2) == pytest.approx([x, y], abs=1e-9)


def test_reference_math_agrees_with_api_robotics():
    np = pytest.importorskip("numpy")
    robotics = pytest.importorskip("apps.api.robotics")
    for case in cr.EXERCISES["fk"].cases + cr.EXERCISES["jacobian"].cases:
        assert np.allclose(robotics.forward(*case.args)["position"][:2], cr.reference_fk(*case.args))
        assert np.allclose(robotics.jacobian(*case.args), cr.reference_jacobian(*case.args))


def test_case_set_covers_unreachable_boundary_and_singular_configurations():
    ik = [cr.reference_ik(*c.args) for c in cr.EXERCISES["ik"].cases]
    assert sum(1 for b in ik if not b) >= 2
    assert any(b and cr._same_angle(b[0][1], b[1][1]) for b in ik)
    jac = [cr.reference_jacobian(*c.args) for c in cr.EXERCISES["jacobian"].cases]
    assert any(abs(j[0][0] * j[1][1] - j[0][1] * j[1][0]) < 1e-9 for j in jac)
    for spec in cr.EXERCISES.values():
        assert sum(c.hidden for c in spec.cases) >= 3


def test_missing_function_fails_clearly(fake):
    fake.responder = lambda p: (harness_line(p, {"phase": "missing", "error": "x", "stdout": ""}), b"", 0)
    out = cr.run_exercise("jacobian", "def other(): pass")
    assert out["status"] == "failed"
    assert out["tests"][0]["name"] == "defines geometric_jacobian" and not out["tests"][0]["passed"]


def test_syntax_and_load_errors_are_errors(fake):
    fake.responder = lambda p: (harness_line(p, {"phase": "compile", "error": "SyntaxError: bad (line 1)", "stdout": ""}), b"", 0)
    out = cr.run_exercise("fk", "def (")
    assert out["status"] == "error" and "SyntaxError" in out["error"]
    fake.responder = lambda p: (harness_line(p, {"phase": "load", "error": "ZeroDivisionError", "stdout": "x"}), b"", 0)
    out = cr.run_exercise("fk", "1/0")
    assert out["status"] == "error" and out["stdout"] == "x"


def test_raised_exception_in_case_fails_that_case(fake):
    def responder(p):
        cases = [{"ok": False, "error": "ValueError: math domain error (line 3 in inverse_kinematics)"}] * len(p["cases"])
        return harness_line(p, {"phase": "run", "cases": cases, "stdout": ""}), b"", 0
    fake.responder = responder
    out = cr.run_exercise("ik", "...")
    assert out["status"] == "failed" and "math domain error" in out["tests"][0]["message"]


# ----------------------------------------------------------------------------- protocol strictness
def _parse(body, nonce="@@n@@", count=1, extra=b""):
    raw = body if isinstance(body, bytes) else (nonce + json.dumps(body)).encode()
    return cr.parse_harness_output(raw + b"\n" + extra, nonce, count)


@pytest.mark.parametrize("body,extra", [
    ({"phase": "run", "cases": [{"ok": True, "value": [1, 2]}], "stdout": "", "bonus": 1}, b""),
    ({"phase": "run", "cases": [{"ok": True, "value": [1, 2], "x": 0}], "stdout": ""}, b""),
    ({"phase": "run", "cases": [{"ok": True, "value": [True, 2]}], "stdout": ""}, b""),
    ({"phase": "run", "cases": [{"ok": True, "value": "1,2"}], "stdout": ""}, b""),
    ({"phase": "run", "cases": [{"ok": True, "value": [[[[[1]]]]]}], "stdout": ""}, b""),
    ({"phase": "run", "cases": [{"ok": True, "value": list(range(9))}], "stdout": ""}, b""),
    ({"phase": "run", "cases": [], "stdout": ""}, b""),
    ({"phase": "pwned", "error": "", "stdout": ""}, b""),
    (b'@@n@@{"phase":"run","cases":[{"ok":true,"value":[NaN,1]}],"stdout":""}', b""),
    (b'@@n@@{"phase":"run","cases":[{"ok":true,"value":[Infinity,1]}],"stdout":""}', b""),
    (b'@@n@@{"phase":"run","phase":"run","cases":[{"ok":true,"value":[1,1]}],"stdout":""}', b""),
    (b"@@n@@not json", b""),
    ({"phase": "run", "cases": [{"ok": True, "value": [1, 2]}], "stdout": ""},
     b'@@n@@{"phase":"run","cases":[{"ok":true,"value":[1,2]}],"stdout":""}'),
    ({"phase": "run", "cases": [{"ok": True, "value": [1, 2]}], "stdout": ""}, b"stray text"),
])
def test_protocol_rejects_invalid_or_extra_data(body, extra):
    with pytest.raises(cr.ProtocolError):
        _parse(body, extra=extra)


def test_protocol_accepts_valid_record():
    data = _parse({"phase": "run", "cases": [{"ok": True, "value": [1.5, -2]}], "stdout": "ok"})
    assert data["cases"][0]["value"] == [1.5, -2]


def test_forged_or_missing_result_is_error(fake):
    fake.responder = lambda p: (b"@@academy-result-forged@@{}\n", b"", 0)
    out = cr.run_exercise("fk", "...")
    assert out["status"] == "error" and "without a valid result" in out["error"]
    assert out["tests"] == []


def test_nonfinite_values_from_container_are_rejected(fake):
    def responder(p):
        line = p["nonce"] + '{"phase":"run","cases":[' + ",".join(['{"ok":true,"value":[NaN,0]}'] * len(p["cases"])) + '],"stdout":""}\n'
        return line.encode(), b"", 0
    fake.responder = responder
    assert cr.run_exercise("fk", "...")["status"] == "error"


# ----------------------------------------------------------------------------- lifecycle
def test_timeout_kills_and_force_removes_container(monkeypatch, fake):
    monkeypatch.setattr(cr, "WALL_TIMEOUT_S", 0.3)
    fake.responder = lambda p: None
    started = time.monotonic()
    out = cr.run_exercise("fk", "while True: pass")
    assert time.monotonic() - started < 3
    assert out["status"] == "timeout" and out["tests"] == []
    name = fake.spawned[0][fake.spawned[0].index("--name") + 1]
    assert fake.removed() == [name]
    rm_call = next(argv for argv, _ in fake.cli_calls if argv[1] == "rm")
    assert rm_call[:3] == [DOCKER, "rm", "--force"]
    assert fake.procs[0].killed
    assert cr._live_containers == set()


def _run_bounded(seconds, *args, **kwargs):
    """Run run_exercise in a thread so a cleanup deadlock fails the test instead of hanging it."""
    box = {}
    worker = threading.Thread(target=lambda: box.setdefault("out", cr.run_exercise(*args, **kwargs)),
                              daemon=True)
    worker.start()
    worker.join(seconds)
    assert not worker.is_alive(), "run_exercise cleanup hung"
    return box["out"]


@pytest.mark.parametrize("rm_result", ["fail", "timeout"])
def test_cleanup_kills_cli_when_rm_fails_while_running(monkeypatch, fake, rm_result):
    # The reader threads are blocked in read() holding the buffered-IO lock. If cleanup
    # closed the pipes before killing the CLI (and rm did not end it), close() deadlocks.
    monkeypatch.setattr(cr, "WALL_TIMEOUT_S", 0.3)
    fake.responder = lambda p: None
    fake.rm_result = rm_result
    out = _run_bounded(5, "fk", "while True: pass")
    assert out["status"] == "timeout"
    proc = fake.procs[0]
    assert proc.killed and proc.returncode == -9
    assert proc.stdout.closed and proc.stderr.closed
    assert len(fake.removed()) == 1
    assert cr._live_containers == set()


def test_cleanup_is_bounded_when_cli_ignores_kill(monkeypatch, fake):
    monkeypatch.setattr(cr, "WALL_TIMEOUT_S", 0.2)
    monkeypatch.setattr(cr, "KILL_WAIT_S", 0.2)
    monkeypatch.setattr(cr, "JOIN_WAIT_S", 0.1)
    fake.responder = lambda p: None
    fake.rm_result = "fail"
    fake.stubborn = True
    started = time.monotonic()
    out = _run_bounded(5, "fk", "while True: pass")
    assert time.monotonic() - started < 2
    assert out["status"] == "timeout"
    proc = fake.procs[0]
    assert proc.killed and proc.returncode is None
    # Readers are still blocked, so their pipes are deliberately left open.
    assert not proc.stdout.closed and not proc.stderr.closed
    assert cr._live_containers == set()
    proc._close_writer("_w_out")  # release the leaked reader threads
    proc._close_writer("_w_err")


def test_output_limit_stops_run(fake):
    fake.responder = lambda p: (b"x" * (cr.OUTPUT_LIMIT_BYTES + 10), b"", 0)
    out = cr.run_exercise("fk", "...")
    assert out["status"] == "error" and "KiB" in out["error"]
    assert len(fake.removed()) == 1


def test_stderr_flood_also_hits_limit(fake):
    fake.responder = lambda p: (b"", b"e" * (cr.OUTPUT_LIMIT_BYTES + 1), 1)
    out = cr.run_exercise("fk", "...")
    assert out["status"] == "error" and len(fake.removed()) == 1


def test_cancel_event_aborts_and_cleans_up(fake):
    fake.responder = lambda p: None
    cancel = threading.Event()
    threading.Timer(0.2, cancel.set).start()
    out = cr.run_exercise("fk", "...", cancel=cancel)
    assert out["status"] == "error" and "cancelled" in out["error"]
    assert len(fake.removed()) == 1


def test_docker_run_failure_is_unavailable_and_cleans_up(fake):
    fake.responder = lambda p: (b"", b"Unable to find image locally", 125)
    out = cr.run_exercise("fk", "...")
    assert out["status"] == "unavailable" and "Unable" not in out["error"]
    assert len(fake.removed()) == 1


def test_spawn_oserror_is_unavailable(monkeypatch, fake):
    def boom(argv):
        raise FileNotFoundError("docker")
    monkeypatch.setattr(cr, "_spawn", boom)
    assert cr.run_exercise("fk", "...")["status"] == "unavailable"
    assert len(fake.removed()) == 1


def test_oom_exit_reports_memory_limit(monkeypatch, fake):
    fake.responder = lambda p: (b"", b"", 137)
    monkeypatch.setattr(cr, "_oom_killed", lambda docker, name: True)
    out = cr.run_exercise("fk", "...")
    assert out["status"] == "error" and "Memory limit" in out["error"]


def test_only_one_active_runner(fake):
    assert cr._run_lock.acquire(blocking=False)
    try:
        out = cr.run_exercise("fk", "...")
    finally:
        cr._run_lock.release()
    assert out["status"] == "unavailable" and "Another" in out["error"]
    assert fake.spawned == []


def test_unique_container_names(fake):
    fake.responder = run_values(cr.reference_fk)
    cr.run_exercise("fk", "...")
    cr.run_exercise("fk", "...")
    names = [argv[argv.index("--name") + 1] for argv in fake.spawned]
    assert len(set(names)) == 2 and all(n.startswith("academy-runner-") for n in names)


# ----------------------------------------------------------------------------- real Docker
docker_only = pytest.mark.skipif(os.environ.get("ACADEMY_TEST_DOCKER") != "1",
                                 reason="set ACADEMY_TEST_DOCKER=1 to run real-container tests")

FK_OK = """
import math
def forward_kinematics(q1, q2, l1, l2):
    return [l1*math.cos(q1) + l2*math.cos(q1+q2), l1*math.sin(q1) + l2*math.sin(q1+q2)]
"""
JAC_OK = """
from math import sin, cos
def geometric_jacobian(q1, q2, l1, l2):
    return ((-l1*sin(q1) - l2*sin(q1+q2), -l2*sin(q1+q2)), (l1*cos(q1) + l2*cos(q1+q2), l2*cos(q1+q2)))
"""
IK_OK = """
import math
def inverse_kinematics(x, y, l1, l2):
    c = (x*x + y*y - l1*l1 - l2*l2) / (2*l1*l2)
    if abs(c) > 1 + 1e-12:
        return []
    c = max(-1.0, min(1.0, c))
    out = []
    for q2 in (math.acos(c), -math.acos(c)):
        out.append([math.atan2(y, x) - math.atan2(l2*math.sin(q2), l1 + l2*math.cos(q2)), q2])
    return out
"""


@pytest.fixture
def real_runner(monkeypatch):
    monkeypatch.setenv(cr.ENABLE_ENV, "1")
    cr._reset_status_cache()
    status = cr.runner_status()
    if not status["available"]:
        pytest.fail(f"Docker runner unavailable: {status['reason']}")
    yield
    cr._reset_status_cache()


def _runner_containers():
    done = subprocess.run(["docker", "ps", "--all", "--quiet", "--filter", f"label={cr.CONTAINER_LABEL}"],
                          capture_output=True, timeout=10, check=True)
    return done.stdout.split()


@docker_only
@pytest.mark.parametrize("exercise,source", [("fk", FK_OK), ("jacobian", JAC_OK), ("ik", IK_OK)])
def test_docker_correct_solutions_pass(real_runner, exercise, source):
    out = cr.run_exercise(exercise, source)
    assert out["status"] == "passed", out
    assert all(t["passed"] for t in out["tests"])
    assert _runner_containers() == []


@docker_only
def test_docker_wrong_answer_fails(real_runner):
    out = cr.run_exercise("fk", FK_OK.replace("q1+q2", "q2"))
    assert out["status"] == "failed"
    assert any(not t["passed"] for t in out["tests"])


@docker_only
def test_docker_ik_without_unreachable_guard_fails_cleanly(real_runner):
    out = cr.run_exercise("ik", IK_OK.replace("    if abs(c) > 1 + 1e-12:\n        return []\n    c = max(-1.0, min(1.0, c))\n", ""))
    assert out["status"] == "failed"
    assert any("math domain error" in t["message"] for t in out["tests"])


@docker_only
def test_docker_syntax_error(real_runner):
    out = cr.run_exercise("fk", "def forward_kinematics(q1, q2, l1, l2)\n    return [0, 0]\n")
    assert out["status"] == "error" and "SyntaxError" in out["error"] and "line 1" in out["error"]


@docker_only
def test_docker_missing_function(real_runner):
    out = cr.run_exercise("jacobian", "def jacobian(q1, q2, l1, l2):\n    return [[0, 0], [0, 0]]\n")
    assert out["status"] == "failed" and out["tests"][0]["name"] == "defines geometric_jacobian"


@docker_only
def test_docker_nonfinite_and_invalid_results_fail(real_runner):
    out = cr.run_exercise("fk", "def forward_kinematics(*a):\n    return [float('nan'), 0]\n")
    assert out["status"] == "failed" and "non-finite" in out["tests"][0]["message"]
    out = cr.run_exercise("fk", "def forward_kinematics(*a):\n    return {'x': 1}\n")
    assert out["status"] == "failed" and "unsupported result type" in out["tests"][0]["message"]


@docker_only
def test_docker_infinite_loop_times_out_and_is_removed(real_runner):
    started = time.monotonic()
    out = cr.run_exercise("fk", "while True:\n    pass\n")
    elapsed = time.monotonic() - started
    assert out["status"] == "timeout"
    assert cr.WALL_TIMEOUT_S <= elapsed < cr.WALL_TIMEOUT_S + 10
    assert _runner_containers() == []


@docker_only
def test_docker_print_flood_is_truncated(real_runner):
    out = cr.run_exercise("fk", "print('x' * 1_000_000)\n" + FK_OK)
    assert out["status"] == "passed"
    assert out["stdout"].endswith("[output truncated]\n") and len(out["stdout"]) < 9000


@docker_only
def test_docker_isolation_properties(real_runner, monkeypatch):
    monkeypatch.setenv("ACADEMY_HOST_SENTINEL", "host-secret-7f3a")
    host_paths = [os.path.abspath(__file__), os.path.expanduser("~"), "/Users", "/var/run/docker.sock"]
    probe = f"""
import os, socket
print("uid", os.getuid())
print("env", "host-secret-7f3a" in repr(dict(os.environ)), "ACADEMY_HOST_SENTINEL" in os.environ)
print("hostpaths", [os.path.exists(p) for p in {host_paths!r}])
print("ifaces", sorted(name for _, name in socket.if_nameindex() if name.startswith(("eth", "en", "veth", "wl"))))
try:
    socket.create_connection(("1.1.1.1", 53), timeout=1).close()
    print("net open")
except OSError:
    print("net blocked")
try:
    socket.getaddrinfo("example.com", 80)
    print("dns open")
except OSError:
    print("dns blocked")
try:
    open("/etc/academy-probe", "w").write("x")
    print("rootfs writable")
except OSError:
    print("rootfs readonly")
open("/tmp/ok", "w").write("x")
print("tmp writable")
""" + FK_OK
    out = cr.run_exercise("fk", probe)
    assert out["status"] == "passed", out
    lines = out["stdout"].splitlines()
    assert "uid 10001" in lines
    assert "env False False" in lines
    assert "hostpaths [False, False, False, False]" in lines
    assert "ifaces []" in lines  # no physical/veth NICs; kernel tunnel stubs may exist but are down
    assert "net blocked" in lines and "dns blocked" in lines
    assert "rootfs readonly" in lines and "tmp writable" in lines
    assert "host-secret-7f3a" not in json.dumps(out)


@docker_only
def test_docker_fork_bomb_and_memory_are_contained(real_runner):
    out = cr.run_exercise("fk", "x = b'x' * (512 * 1024 * 1024)\n" + FK_OK)
    assert out["status"] == "error"
    out = cr.run_exercise("fk", "import os\nfor _ in range(200):\n    try:\n        os.fork() or os._exit(0)\n    except OSError:\n        print('fork refused'); break\n" + FK_OK)
    assert out["status"] in ("passed", "error")
    assert _runner_containers() == []
