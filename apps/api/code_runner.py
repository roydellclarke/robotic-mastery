"""Isolated Python exercise runner for the Robotics Mastery Academy.

Security model
--------------
Learner source is never executed on the host. Each check starts one short-lived
Docker container from a fixed, locally present image (``--pull=never``) with no
network, a read-only root filesystem, no host mounts, no forwarded host
environment, a non-root uid, every capability dropped, ``no-new-privileges`` and
tight memory/CPU/pid/file limits. The learner source and the case inputs reach
the container over stdin as JSON; nothing learner-controlled is placed in argv
and no shell is involved anywhere.

The container is the only security boundary. Inside it the learner can inspect
and tamper with the harness (including forging the result line), so results
are formative feedback, not proof of academic work. Expected answers are
computed here, on the host, with trusted math; the container only reports the
values the learner's functions returned, and those values are strictly
validated before grading.

The runner is opt-in (``ACADEMY_CODE_RUNNER=1``) and fails closed: if it is
disabled, if the Docker CLI/engine is missing, or if the configured image is
not present locally, every call returns ``status: 'unavailable'``. There is no
host fallback.
"""

from __future__ import annotations

import atexit
import json
import logging
import math
import os
import re
import secrets
import shutil
import subprocess
import threading
import time
from dataclasses import dataclass
from typing import Any, Callable

log = logging.getLogger(__name__)

DEFAULT_IMAGE = "python:3.11.14-slim-bookworm"
ENABLE_ENV = "ACADEMY_CODE_RUNNER"
IMAGE_ENV = "ACADEMY_RUNNER_IMAGE"
DOCKER_BIN_ENV = "ACADEMY_DOCKER_BIN"

MAX_SOURCE_CHARS = 16_000
WALL_TIMEOUT_S = 8.0
OUTPUT_LIMIT_BYTES = 64 * 1024
LEARNER_OUTPUT_CHARS = 8_192
HEALTH_TIMEOUT_S = 5.0
CLEANUP_TIMEOUT_S = 10.0
KILL_WAIT_S = 2.0   # wait for the docker CLI after SIGKILL
JOIN_WAIT_S = 0.5   # per I/O thread, after the CLI is gone
STATUS_CACHE_TTL_S = 15.0
CONTAINER_UID = "10001:10001"
CONTAINER_LABEL = "org.robotics-academy.runner=1"
ABS_TOL = 1e-6
REL_TOL = 1e-6

ISOLATION = "docker"
FORMATIVE_NOTE = (
    "Formative check only. Code runs in an isolated container that the learner can "
    "inspect, so a pass is feedback, not proof of mastery."
)

# Docker image references: optional registry[:port]/, path, optional :tag, optional @sha256 digest.
# Anchored and never starting with '-', so the value can never be read as a CLI flag.
_IMAGE_RE = re.compile(
    r"^(?:[a-z0-9][a-z0-9.-]*(?::[0-9]{1,5})?/)?"
    r"[a-z0-9][a-z0-9._/-]{0,200}"
    r"(?::[A-Za-z0-9_][A-Za-z0-9_.-]{0,127})?"
    r"(?:@sha256:[a-f0-9]{64})?$"
)
_CLI_ENV_KEYS = (
    "PATH", "HOME", "USER", "LOGNAME", "TMPDIR", "LANG", "XDG_RUNTIME_DIR",
    "DOCKER_HOST", "DOCKER_CONTEXT", "DOCKER_CONFIG", "DOCKER_CERT_PATH", "DOCKER_TLS_VERIFY",
)


# --------------------------------------------------------------------------------------
# In-container harness. Trusted code, passed via ``python -I -B -c``. It contains no
# learner data; the learner source arrives on stdin.
# --------------------------------------------------------------------------------------
HARNESS = r'''
import builtins, io, json, math, os, sys, traceback

_MAX_INPUT = 262144
_MAX_CAPTURE = %(capture)d
_FUNCTIONS = {"fk": "forward_kinematics", "ik": "inverse_kinematics", "jacobian": "geometric_jacobian"}


class _Capture(io.TextIOBase):
    def __init__(self):
        self.parts = []
        self.size = 0
        self.truncated = False

    def writable(self):
        return True

    def write(self, s):
        if not isinstance(s, str):
            raise TypeError("write() argument must be str")
        room = _MAX_CAPTURE - self.size
        if room > 0:
            piece = s[:room]
            self.parts.append(piece)
            self.size += len(piece)
        if len(s) > max(room, 0):
            self.truncated = True
        return len(s)

    def text(self):
        return "".join(self.parts) + ("\n[output truncated]\n" if self.truncated else "")


def _describe(exc):
    try:
        detail = str(exc)
    except BaseException:
        detail = "<unprintable exception>"
    if isinstance(exc, SyntaxError) and exc.filename == "<exercise>":
        return (type(exc).__name__ + ": " + str(exc.msg))[:400] + " (line %%s)" %% (exc.lineno,)
    message = (type(exc).__name__ + (": " + detail if detail else ""))[:400]
    try:
        frames = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename == "<exercise>"]
    except BaseException:
        frames = []
    if frames:
        return message + " (line %%s in %%s)" %% (frames[-1].lineno, frames[-1].name)
    return message


def _plain(value, depth=0):
    if depth > 3:
        raise ValueError("result is nested too deeply")
    if isinstance(value, bool):
        raise ValueError("result contains a boolean, expected numbers")
    if isinstance(value, (int, float)):
        number = float(value)
        if not math.isfinite(number):
            raise ValueError("result contains a non-finite number")
        return number
    if isinstance(value, (list, tuple)):
        if len(value) > 8:
            raise ValueError("result has too many elements")
        return [_plain(item, depth + 1) for item in value]
    raise ValueError("unsupported result type " + type(value).__name__)


def _main():
    result_fd = os.dup(1)
    devnull = os.open(os.devnull, os.O_RDWR)
    os.dup2(devnull, 1)
    os.dup2(devnull, 2)
    request = json.loads(sys.stdin.buffer.read(_MAX_INPUT + 1))
    os.dup2(devnull, 0)
    nonce = request["nonce"]
    exercise = request["exercise"]
    cases = request["cases"]
    source = request["source"]
    del request
    capture = _Capture()
    sys.stdout = sys.stderr = capture
    sys.stdin = io.StringIO("")

    def finish(payload):
        payload["stdout"] = capture.text()
        data = (nonce + json.dumps(payload, allow_nan=False, separators=(",", ":")) + "\n").encode()
        view = memoryview(data)
        while view:
            view = view[os.write(result_fd, view):]
        os._exit(0)

    try:
        code = compile(source, "<exercise>", "exec", dont_inherit=True)
    except BaseException as exc:
        finish({"phase": "compile", "error": _describe(exc)})
    namespace = {"__name__": "__exercise__", "__builtins__": builtins}
    try:
        exec(code, namespace)
    except BaseException as exc:
        finish({"phase": "load", "error": _describe(exc)})
    name = _FUNCTIONS[exercise]
    function = namespace.get(name)
    if not callable(function):
        finish({"phase": "missing", "error": name + " is not defined as a function"})
    results = []
    for args in cases:
        try:
            results.append({"ok": True, "value": _plain(function(*args))})
        except BaseException as exc:
            results.append({"ok": False, "error": _describe(exc)})
    finish({"phase": "run", "cases": results})


_main()
''' % {"capture": LEARNER_OUTPUT_CHARS}


# --------------------------------------------------------------------------------------
# Trusted reference math (host side). Planar 2-link arm, angles in radians, lengths in m.
# --------------------------------------------------------------------------------------
def reference_fk(q1: float, q2: float, l1: float, l2: float) -> list[float]:
    return [l1 * math.cos(q1) + l2 * math.cos(q1 + q2), l1 * math.sin(q1) + l2 * math.sin(q1 + q2)]


def reference_jacobian(q1: float, q2: float, l1: float, l2: float) -> list[list[float]]:
    s1, c1 = math.sin(q1), math.cos(q1)
    s12, c12 = math.sin(q1 + q2), math.cos(q1 + q2)
    return [[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]]


def reference_ik(x: float, y: float, l1: float, l2: float) -> list[list[float]]:
    """Both elbow branches (may coincide at the workspace boundary); [] when unreachable."""
    c = (x * x + y * y - l1 * l1 - l2 * l2) / (2 * l1 * l2)
    if abs(c) > 1 + 1e-10:
        return []
    branches = []
    for sign in (1.0, -1.0):
        q2 = sign * math.acos(max(-1.0, min(1.0, c)))
        q1 = math.atan2(y, x) - math.atan2(l2 * math.sin(q2), l1 + l2 * math.cos(q2))
        branches.append([q1, q2])
    return branches


# --------------------------------------------------------------------------------------
# Curated cases. Hidden cases never reveal inputs or expected values to the learner UI
# (they are still visible inside the container, which is acceptable for formative use).
# --------------------------------------------------------------------------------------
@dataclass(frozen=True)
class Case:
    args: tuple[float, float, float, float]
    hidden: bool = False


@dataclass(frozen=True)
class Exercise:
    key: str
    function: str
    label: str
    cases: tuple[Case, ...]
    grade: Callable[[Any, tuple[float, float, float, float]], tuple[bool, str]]


def _close(a: float, b: float) -> bool:
    return math.isclose(a, b, rel_tol=REL_TOL, abs_tol=ABS_TOL)


def _same_angle(a: float, b: float) -> bool:
    return abs(math.remainder(a - b, math.tau)) <= ABS_TOL + REL_TOL * max(abs(a), abs(b), 1.0)


def _is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def _is_vector(value: Any, length: int) -> bool:
    return isinstance(value, list) and len(value) == length and all(_is_number(v) for v in value)


def _fmt(values: Any) -> str:
    if isinstance(values, list):
        return "[" + ", ".join(_fmt(v) for v in values) + "]"
    return f"{values:.6g}"


def _grade_fk(value: Any, args: tuple[float, ...]) -> tuple[bool, str]:
    if not _is_vector(value, 2):
        return False, "forward_kinematics must return [x, y] as two finite numbers"
    expected = reference_fk(*args)
    if all(_close(v, e) for v, e in zip(value, expected)):
        return True, "end-effector position matches"
    return False, f"returned {_fmt(value)}, expected {_fmt(expected)}"


def _grade_jacobian(value: Any, args: tuple[float, ...]) -> tuple[bool, str]:
    if not (isinstance(value, list) and len(value) == 2 and all(_is_vector(row, 2) for row in value)):
        return False, "geometric_jacobian must return a 2x2 nested list of finite numbers"
    expected = reference_jacobian(*args)
    if all(_close(value[r][c], expected[r][c]) for r in range(2) for c in range(2)):
        return True, "Jacobian matches"
    return False, f"returned {_fmt(value)}, expected {_fmt(expected)}"


def _grade_ik(value: Any, args: tuple[float, ...]) -> tuple[bool, str]:
    if not isinstance(value, list):
        return False, "inverse_kinematics must return a list of [q1, q2] branches"
    expected = reference_ik(*args)
    if not expected:
        if value == []:
            return True, "unreachable target correctly returns []"
        return False, "target is outside the workspace; expected []"
    if not value:
        return False, "target is reachable but no branch was returned"
    if len(value) > 2:
        return False, "a planar 2-link arm has at most two IK branches"
    if not all(_is_vector(branch, 2) for branch in value):
        return False, "each branch must be [q1, q2] as two finite numbers"
    distinct: list[list[float]] = []
    for branch in expected:
        if not any(all(_same_angle(a, b) for a, b in zip(branch, kept)) for kept in distinct):
            distinct.append(branch)

    def matches(branch: list[float]) -> bool:
        return any(all(_same_angle(a, b) for a, b in zip(branch, e)) for e in distinct)

    wrong = [branch for branch in value if not matches(branch)]
    if wrong:
        reached = reference_fk(wrong[0][0], wrong[0][1], args[2], args[3])
        return False, f"branch {_fmt(wrong[0])} reaches {_fmt(reached)}, not the target {_fmt(list(args[:2]))}"
    missing = [e for e in distinct if not any(all(_same_angle(a, b) for a, b in zip(v, e)) for v in value)]
    if missing:
        return False, f"missing a branch; expected {len(distinct)} distinct solution(s)"
    return True, f"all {len(distinct)} branch(es) found"


_PI = math.pi
EXERCISES: dict[str, Exercise] = {
    "fk": Exercise(
        "fk", "forward_kinematics", "FK",
        (
            Case((0.0, 0.0, 1.0, 1.0)),
            Case((_PI / 2, 0.0, 1.0, 1.0)),
            Case((0.3, 0.7, 1.5, 1.0)),
            Case((-1.2, 2.1, 0.8, 0.5), hidden=True),
            Case((2.9, -2.4, 1.2, 0.7), hidden=True),
            Case((_PI, -_PI / 2, 0.6, 1.4), hidden=True),
            Case((-2.6, -1.9, 2.0, 0.25), hidden=True),
        ),
        _grade_fk,
    ),
    "jacobian": Exercise(
        "jacobian", "geometric_jacobian", "Jacobian",
        (
            Case((0.0, 0.0, 1.0, 1.0)),
            Case((0.4, 0.8, 1.5, 1.0)),
            Case((-2.0, 1.3, 0.7, 0.9), hidden=True),
            Case((1.1, -0.6, 2.0, 0.5), hidden=True),
            Case((0.25, _PI, 1.0, 1.0), hidden=True),
            Case((3.0, -2.2, 0.4, 1.6), hidden=True),
        ),
        _grade_jacobian,
    ),
    "ik": Exercise(
        "ik", "inverse_kinematics", "IK",
        (
            Case((1.2, 0.9, 1.5, 1.0)),
            Case((5.0, 0.0, 1.5, 1.0)),
            Case((2.5, 0.0, 1.5, 1.0), hidden=True),
            Case((-0.4, -1.1, 1.0, 0.8), hidden=True),
            Case((0.1, 0.1, 1.5, 1.0), hidden=True),
            Case((0.0, -1.2, 0.9, 0.9), hidden=True),
            Case((-1.7, 0.35, 1.2, 0.8), hidden=True),
        ),
        _grade_ik,
    ),
}


def _case_name(exercise: Exercise, index: int, case: Case) -> str:
    if case.hidden:
        return f"{exercise.label} hidden case {index}"
    a, b, l1, l2 = case.args
    first = "q" if exercise.key != "ik" else "target"
    return f"{exercise.label} case {index}: {first}=({a:.4g}, {b:.4g}), l=({l1:.4g}, {l2:.4g})"


# --------------------------------------------------------------------------------------
# Docker CLI plumbing. Everything is an argv list; shell=False everywhere.
# --------------------------------------------------------------------------------------
def configured_image() -> str:
    return os.environ.get(IMAGE_ENV, "").strip() or DEFAULT_IMAGE


def _valid_image(image: str) -> bool:
    return bool(_IMAGE_RE.fullmatch(image)) and len(image) <= 255


def _docker_binary() -> str | None:
    override = os.environ.get(DOCKER_BIN_ENV, "").strip()
    if override:
        if os.path.isabs(override) and os.path.isfile(override) and os.access(override, os.X_OK):
            return override
        return None
    return shutil.which("docker")


def _cli_env() -> dict[str, str]:
    return {k: os.environ[k] for k in _CLI_ENV_KEYS if k in os.environ}


def _run_cli(argv: list[str], timeout: float) -> subprocess.CompletedProcess[bytes]:
    """Run a short Docker CLI command with a hard timeout. Raises on timeout/OS error."""
    return subprocess.run(
        argv, stdin=subprocess.DEVNULL, capture_output=True, timeout=timeout,
        env=_cli_env(), check=False, shell=False, close_fds=True,
    )


def _spawn(argv: list[str]) -> subprocess.Popen[bytes]:
    return subprocess.Popen(
        argv, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        env=_cli_env(), shell=False, close_fds=True, start_new_session=True,
    )


def build_run_args(name: str, image: str) -> list[str]:
    """Arguments after the docker binary. Contains no learner data."""
    if not re.fullmatch(r"academy-runner-[a-f0-9]{16}", name):
        raise ValueError("invalid container name")
    if not _valid_image(image):
        raise ValueError("invalid image reference")
    return [
        "run", "--interactive",
        "--name", name,
        "--label", CONTAINER_LABEL,
        "--pull=never",
        "--network=none",
        "--read-only",
        "--tmpfs", "/tmp:rw,noexec,nosuid,nodev,size=4m,mode=1777",
        "--workdir", "/tmp",
        "--user", CONTAINER_UID,
        "--cap-drop=ALL",
        "--security-opt=no-new-privileges",
        "--ipc=none",
        "--hostname", "academy-runner",
        "--memory=128m",
        "--memory-swap=128m",
        "--cpus=1",
        "--pids-limit=32",
        "--ulimit", "nofile=64:64",
        "--ulimit", "nproc=32:32",
        "--ulimit", "fsize=1048576:1048576",
        "--ulimit", "core=0:0",
        "--log-driver=none",
        "--entrypoint", "python3",
        image,
        "-I", "-B", "-c", HARNESS,
    ]


# --------------------------------------------------------------------------------------
# Health/status
# --------------------------------------------------------------------------------------
_status_lock = threading.Lock()
_status_cache: tuple[float, tuple[str, str, str], dict[str, Any]] | None = None


def _reset_status_cache() -> None:
    global _status_cache
    with _status_lock:
        _status_cache = None


def _limits() -> dict[str, Any]:
    return {
        "max_source_chars": MAX_SOURCE_CHARS, "wall_timeout_s": WALL_TIMEOUT_S,
        "output_limit_bytes": OUTPUT_LIMIT_BYTES, "memory": "128m", "cpus": 1, "pids": 32,
        "network": "none", "concurrency": 1,
    }


def runner_status() -> dict[str, Any]:
    """Report whether isolated checks can run. Never raises; fails closed."""
    global _status_cache
    enabled = os.environ.get(ENABLE_ENV, "").strip() == "1"
    image = configured_image()
    docker = _docker_binary() or ""
    base: dict[str, Any] = {
        "enabled": enabled, "available": False, "isolation": ISOLATION, "image": image,
        "engine": None, "reason": None, "limits": _limits(), "note": FORMATIVE_NOTE,
    }
    if not enabled:
        return {**base, "reason": f"Code runner is disabled; set {ENABLE_ENV}=1 to enable it."}
    if not _valid_image(image):
        return {**base, "reason": f"{IMAGE_ENV} is not a valid image reference."}
    if not docker:
        return {**base, "reason": "Docker CLI not found."}
    key = (docker, image, os.environ.get("DOCKER_HOST", "") + "|" + os.environ.get("DOCKER_CONTEXT", ""))
    with _status_lock:
        if _status_cache and _status_cache[1] == key and time.monotonic() - _status_cache[0] < STATUS_CACHE_TTL_S:
            return dict(_status_cache[2])
    result = _probe(base, docker, image)
    with _status_lock:
        _status_cache = (time.monotonic(), key, result)
    return dict(result)


def _probe(base: dict[str, Any], docker: str, image: str) -> dict[str, Any]:
    try:
        version = _run_cli([docker, "version", "--format", "{{.Server.Version}}"], HEALTH_TIMEOUT_S)
    except subprocess.TimeoutExpired:
        return {**base, "reason": "Docker engine did not respond in time."}
    except OSError:
        return {**base, "reason": "Docker CLI could not be started."}
    if version.returncode != 0:
        return {**base, "reason": "Docker engine is not reachable."}
    engine = version.stdout.decode("utf-8", "replace").strip()[:64] or None
    try:
        inspect = _run_cli([docker, "image", "inspect", "--format", "{{.Id}}", image], HEALTH_TIMEOUT_S)
    except subprocess.TimeoutExpired:
        return {**base, "engine": engine, "reason": "Docker image check timed out."}
    except OSError:
        return {**base, "engine": engine, "reason": "Docker CLI could not be started."}
    if inspect.returncode != 0:
        return {**base, "engine": engine,
                "reason": f"Runner image {image} is not present locally; run scripts/prepare_python_runner.sh."}
    return {**base, "engine": engine, "available": True}


# --------------------------------------------------------------------------------------
# Execution
# --------------------------------------------------------------------------------------
_run_lock = threading.Lock()
_live_lock = threading.Lock()
_live_containers: set[tuple[str, str]] = set()


class ProtocolError(Exception):
    """The container produced output that does not follow the harness protocol."""


class _BoundedReader(threading.Thread):
    def __init__(self, stream: Any, limit: int, overflow: threading.Event) -> None:
        super().__init__(daemon=True)
        self.stream = stream
        self.limit = limit
        self.overflow = overflow
        self.chunks: list[bytes] = []
        self.size = 0

    def run(self) -> None:
        read = getattr(self.stream, "read1", None) or self.stream.read
        try:
            while True:
                chunk = read(65536)
                if not chunk:
                    return
                room = self.limit - self.size
                if len(chunk) > room:
                    self.chunks.append(chunk[:room])
                    self.size = self.limit
                    self.overflow.set()
                    return
                self.chunks.append(chunk)
                self.size += len(chunk)
        except (OSError, ValueError):
            return

    def data(self) -> bytes:
        return b"".join(self.chunks)


def _remove_container(docker: str, name: str) -> None:
    try:
        done = _run_cli([docker, "rm", "--force", "--volumes", name], CLEANUP_TIMEOUT_S)
        if done.returncode != 0 and b"No such container" not in done.stderr:
            log.warning("code runner: could not remove container %s (exit %s)", name, done.returncode)
    except (subprocess.TimeoutExpired, OSError) as exc:
        log.warning("code runner: cleanup of %s failed: %s", name, type(exc).__name__)


def _oom_killed(docker: str, name: str) -> bool:
    try:
        done = _run_cli([docker, "inspect", "--format", "{{.State.OOMKilled}}", name], HEALTH_TIMEOUT_S)
    except (subprocess.TimeoutExpired, OSError):
        return False
    return done.returncode == 0 and done.stdout.strip() == b"true"


@atexit.register
def _cleanup_all() -> None:
    with _live_lock:
        pending = list(_live_containers)
    for docker, name in pending:
        _remove_container(docker, name)


def _response(status: str, tests: list[dict[str, Any]] | None = None, stdout: str = "",
              error: str | None = None) -> dict[str, Any]:
    out: dict[str, Any] = {"status": status, "tests": tests or [], "stdout": stdout, "isolation": ISOLATION}
    if error is not None:
        out["error"] = error
    return out


def run_exercise(exercise: str, source: str, *, cancel: threading.Event | None = None) -> dict[str, Any]:
    """Run learner ``source`` for ``exercise`` ('fk' | 'ik' | 'jacobian') inside Docker.

    ``cancel`` lets a caller (e.g. a request handler that sees a client disconnect)
    abort the run; the container is force-removed either way.
    """
    spec = EXERCISES.get(exercise) if isinstance(exercise, str) else None
    if spec is None:
        return _response("error", error="Unknown exercise; expected one of: fk, ik, jacobian.")
    if not isinstance(source, str):
        return _response("error", error="Source must be text.")
    if len(source) > MAX_SOURCE_CHARS:
        return _response("error", error=f"Source is longer than {MAX_SOURCE_CHARS} characters.")
    if "\x00" in source:
        return _response("error", error="Source contains a NUL character.")
    status = runner_status()
    if not status["available"]:
        return _response("unavailable", error=status["reason"])
    docker = _docker_binary()
    if not docker:
        return _response("unavailable", error="Docker CLI not found.")
    if not _run_lock.acquire(blocking=False):
        return _response("unavailable", error="Another code check is running; try again in a few seconds.")
    try:
        return _execute(spec, source, docker, status["image"], cancel)
    finally:
        _run_lock.release()


def _execute(spec: Exercise, source: str, docker: str, image: str,
             cancel: threading.Event | None) -> dict[str, Any]:
    name = "academy-runner-" + secrets.token_hex(8)
    nonce = "@@academy-result-" + secrets.token_hex(16) + "@@"
    payload = json.dumps({
        "nonce": nonce, "exercise": spec.key, "source": source,
        "cases": [list(case.args) for case in spec.cases],
    }).encode("utf-8")
    argv = [docker, *build_run_args(name, image)]
    with _live_lock:
        _live_containers.add((docker, name))
    proc: Any = None
    # (stream, thread that may be blocked on it) -- cleanup must not close a stream
    # whose owning thread is still inside read()/write(): the buffered-IO lock would
    # make close() block forever.
    io_owners: list[tuple[Any, threading.Thread | None]] = []
    try:
        try:
            proc = _spawn(argv)
        except OSError:
            return _response("unavailable", error="Docker CLI could not be started.")
        io_owners = [(proc.stdin, None), (proc.stdout, None), (proc.stderr, None)]
        overflow = threading.Event()
        out_reader = _BoundedReader(proc.stdout, OUTPUT_LIMIT_BYTES, overflow)
        err_reader = _BoundedReader(proc.stderr, OUTPUT_LIMIT_BYTES, overflow)
        io_owners[1] = (proc.stdout, out_reader)
        io_owners[2] = (proc.stderr, err_reader)
        out_reader.start()
        err_reader.start()

        def feed() -> None:
            try:
                proc.stdin.write(payload)
                proc.stdin.close()
            except (OSError, ValueError):
                pass

        feeder = threading.Thread(target=feed, daemon=True)
        io_owners[0] = (proc.stdin, feeder)
        feeder.start()
        deadline = time.monotonic() + WALL_TIMEOUT_S
        outcome = "exited"
        while proc.poll() is None:
            if overflow.is_set():
                outcome = "overflow"
                break
            if cancel is not None and cancel.is_set():
                outcome = "cancelled"
                break
            if time.monotonic() >= deadline:
                outcome = "timeout"
                break
            time.sleep(0.02)
        if outcome == "exited":
            out_reader.join(2.0)
            err_reader.join(2.0)
            if overflow.is_set():
                outcome = "overflow"
        if outcome == "timeout":
            return _response("timeout", error=f"Time limit of {WALL_TIMEOUT_S:g} s exceeded (check for infinite loops).")
        if outcome == "cancelled":
            return _response("error", error="Check was cancelled.")
        if outcome == "overflow":
            return _response("error", error=f"Output exceeded {OUTPUT_LIMIT_BYTES // 1024} KiB.")
        code = proc.returncode
        stderr = err_reader.data()
        if code in (125, 126, 127):
            log.warning("code runner: docker run failed (exit %s): %s", code, stderr[:500].decode("utf-8", "replace"))
            _reset_status_cache()
            return _response("unavailable", error="The isolated runner could not start a container.")
        try:
            result = parse_harness_output(out_reader.data(), nonce, len(spec.cases))
        except ProtocolError as exc:
            if code == 137 and _oom_killed(docker, name):
                return _response("error", error="Memory limit (128 MiB) exceeded.")
            detail = f" (exit status {code})" if code else ""
            return _response("error", error=f"The exercise process ended without a valid result{detail}: {exc}")
        return grade(spec, result)
    finally:
        try:
            # 1. Kill the container (normally also ends the attached CLI and its pipes).
            _remove_container(docker, name)
            # 2. End the CLI ourselves in case removal failed or did not reach it.
            if proc is not None:
                _stop_cli(proc, name)
            # 3. Only now release pipes, never under a thread still blocked on them.
            _release_streams(io_owners, name)
        finally:
            with _live_lock:
                _live_containers.discard((docker, name))


def _stop_cli(proc: Any, name: str) -> None:
    if proc.poll() is None:
        try:
            proc.kill()
        except OSError:
            pass
    try:
        proc.wait(timeout=KILL_WAIT_S)
    except subprocess.TimeoutExpired:
        log.warning("code runner: docker CLI for %s did not exit after SIGKILL", name)


def _release_streams(io_owners: list[tuple[Any, threading.Thread | None]], name: str) -> None:
    for stream, owner in io_owners:
        if owner is not None and owner.ident is not None:
            owner.join(JOIN_WAIT_S)
            if owner.is_alive():
                # Closing would deadlock on the buffered-IO lock this thread holds.
                # It is a daemon thread; leave the stream to it rather than hang.
                log.warning("code runner: I/O thread for %s still blocked; leaving its pipe open", name)
                continue
        try:
            stream.close()
        except (OSError, ValueError, AttributeError):
            pass


def _reject_constant(token: str) -> Any:
    raise ProtocolError(f"non-finite constant {token} in result")


def _unique_object(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for key, value in pairs:
        if key in out:
            raise ProtocolError("duplicate key in result")
        out[key] = value
    return out


def parse_harness_output(stdout: bytes, nonce: str, case_count: int) -> dict[str, Any]:
    """Strictly parse the single result line the harness writes. Raises ProtocolError."""
    marker = nonce.encode("ascii")
    lines = [line for line in stdout.split(b"\n") if line.strip()]
    hits = [line for line in lines if line.startswith(marker)]
    if len(hits) != 1:
        raise ProtocolError("expected exactly one result record")
    if len(lines) != 1:
        raise ProtocolError("unexpected extra output")
    try:
        data = json.loads(hits[0][len(marker):].decode("utf-8"),
                          parse_constant=_reject_constant, object_pairs_hook=_unique_object)
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ProtocolError("result is not valid JSON") from exc
    if not isinstance(data, dict):
        raise ProtocolError("result is not an object")
    phase = data.get("phase")
    expected_keys = {"phase", "cases", "stdout"} if phase == "run" else {"phase", "error", "stdout"}
    if phase not in ("compile", "load", "missing", "run") or set(data) != expected_keys:
        raise ProtocolError("result has an unexpected shape")
    if not isinstance(data["stdout"], str) or len(data["stdout"]) > LEARNER_OUTPUT_CHARS + 64:
        raise ProtocolError("invalid stdout field")
    if phase != "run":
        if not isinstance(data["error"], str) or len(data["error"]) > 1000:
            raise ProtocolError("invalid error field")
        return data
    cases = data["cases"]
    if not isinstance(cases, list) or len(cases) != case_count:
        raise ProtocolError("wrong number of case results")
    for item in cases:
        if not isinstance(item, dict) or not isinstance(item.get("ok"), bool):
            raise ProtocolError("invalid case result")
        if item["ok"]:
            if set(item) != {"ok", "value"} or not _valid_value(item["value"], 0):
                raise ProtocolError("invalid case value")
        elif set(item) != {"ok", "error"} or not isinstance(item["error"], str) or len(item["error"]) > 1000:
            raise ProtocolError("invalid case error")
    return data


def _valid_value(value: Any, depth: int) -> bool:
    if depth > 3:
        return False
    if isinstance(value, list):
        return len(value) <= 8 and all(_valid_value(v, depth + 1) for v in value)
    return _is_number(value)


def grade(spec: Exercise, result: dict[str, Any]) -> dict[str, Any]:
    stdout = result["stdout"]
    phase = result["phase"]
    if phase == "compile":
        return _response("error", stdout=stdout, error=f"Your code could not be compiled: {result['error']}")
    if phase == "load":
        return _response("error", stdout=stdout, error=f"Your code raised an error while loading: {result['error']}")
    if phase == "missing":
        message = f"Define a function named {spec.function}."
        test = {"name": f"defines {spec.function}", "passed": False, "message": message}
        return _response("failed", [test], stdout, error=message)
    tests = []
    for index, (case, item) in enumerate(zip(spec.cases, result["cases"]), start=1):
        if item["ok"]:
            passed, message = spec.grade(item["value"], case.args)
        else:
            passed, message = False, f"raised {item['error']}"
        if case.hidden and not passed:
            message = "hidden configuration failed: " + _hide_numbers(message)
        tests.append({"name": _case_name(spec, index, case), "passed": passed, "message": message})
    status = "passed" if all(t["passed"] for t in tests) else "failed"
    return _response(status, tests, stdout)


def _hide_numbers(message: str) -> str:
    """Strip the expected/target values from hidden-case feedback."""
    for cut in (", expected", ", not the target", "; expected ["):
        if cut in message:
            return message.split(cut, 1)[0]
    return message
