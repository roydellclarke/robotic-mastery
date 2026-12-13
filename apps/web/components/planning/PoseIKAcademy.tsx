"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { serialKinematics, mechanisms } from "../../lib/engineering";
import {
  analyticalEulerJacobian,
  poseIK,
  initialPoseSettings,
} from "../../lib/pose-ik";
import { framePose } from "../../lib/math";
import { homogeneous } from "../../lib/advanced-spatial";
import { type Vec3 } from "../../lib/spatial";
import { poseTeaching as teaching } from "../../lib/pose-teaching";
import {
  poseEvidenceKey,
  emptyPoseBook,
  loadPoseBook,
  poseCase,
} from "../../lib/pose-evidence";
import SpatialParameter from "../spatial/SpatialParameter";
import CollapsibleControls from "../CollapsibleControls";
import LabBoundary from "../LabBoundary";
import { useLabTimeline } from "../spatial/useLabTimeline";
const Scene = dynamic(() => import("./ChainScene"), { ssr: false });
const f = (x: number) => (Math.abs(x) < 1e-10 ? 0 : x).toFixed(6),
  vec = (v: number[]) => `[${v.map(f).join(", ")}]`;
function initialTarget() {
  const q = [0.6, -0.6, 0.9, 0.5, 0.5, -0.1],
    m = serialKinematics("six-axis", q),
    angles = analyticalEulerJacobian("six-axis", q).angles;
  return { position: m.tip, angles };
}
export default function PoseIKAcademy() {
  const [seed, setSeed] = useState([...mechanisms["six-axis"].home]),
    [target, setTarget] = useState(initialTarget),
    [settings, setSettings] = useState(initialPoseSettings),
    [stage, setStage] = useState("Explore"),
    [group, setGroup] = useState("Iterations"),
    [selected, setSelected] = useState(0),
    [expanded, setExpanded] = useState(true),
    [book, setBook] = useState(emptyPoseBook),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [angle, setAngle] = useState(""),
    [cost, setCost] = useState(""),
    [feedback, setFeedback] = useState("");
  const time = useLabTimeline(),
    r = framePose({
      roll: target.angles[0],
      pitch: target.angles[1],
      yaw: target.angles[2],
      x: 0,
      y: 0,
      z: 0,
    })
      .matrix.slice(0, 3)
      .map((row) => row.slice(0, 3)),
    rows = useMemo(
      () =>
        poseIK(
          "six-axis",
          seed,
          { position: target.position, rotation: r },
          settings,
        ),
      [seed, target, settings],
    ),
    iteration = Math.round(time.time * (rows.length - 1)),
    row = rows[iteration],
    last = rows.at(-1)!,
    m = serialKinematics("six-axis", row.q),
    analytical = analyticalEulerJacobian("six-axis", row.q),
    task = poseCase(book.attempts.length);
  useEffect(() => {
    try {
      setBook(loadPoseBook(localStorage.getItem(poseEvidenceKey)));
    } catch {
      setError("Storage unavailable; export your work.");
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(poseEvidenceKey, JSON.stringify(book));
      } catch {
        setError("Storage unavailable; export your work.");
      }
  }, [ready, book]);
  function reset() {
    setSeed([...mechanisms["six-axis"].home]);
    setTarget(initialTarget());
    setSettings(initialPoseSettings());
    time.reset();
  }
  const param = (
    label: string,
    value: number,
    change: (v: number) => void,
    min: number,
    max: number,
    step = 0.01,
  ) => (
    <SpatialParameter
      label={label}
      inputLabel={label}
      sliderLabel={`${label} slider`}
      value={value}
      onChange={(v) => {
        time.setPlaying(false);
        change(v);
      }}
      min={min}
      max={max}
      step={step}
    />
  );
  return (
    <section
      className="engineering-academy planning-academy"
      aria-label="Six-axis full pose inverse kinematics"
    >
      <h2>Six-axis pose IK & analytical Jacobians</h2>
      <nav className="spatial-tabs" aria-label="Pose learning stages">
        {["Explore", "Worked reconstruction", "Independent evidence"].map(
          (s) => (
            <button
              key={s}
              className={s === stage ? "active" : ""}
              onClick={() => {
                setStage(s);
                time.setPlaying(false);
              }}
            >
              {s}
            </button>
          ),
        )}
      </nav>
      {stage === "Explore" && (
        <>
          <article>
            <h3>W · Why this matters</h3>
            <p>{teaching.why}</p>
            <p>
              Objective: reconstruct both pose residuals, compare an accepted
              correction with the actual pose and distinguish solver,
              representation and mechanism failures.
            </p>
            <h3>A · Aligning a key</h3>
            <p>{teaching.analogy}</p>
            <p>
              <strong>Limit:</strong> {teaching.limit}
            </p>
          </article>
          <h3>D · Target frame and accepted iteration</h3>
          <div
            className={`engineering-interaction ${expanded ? "" : "controls-collapsed"}`}
          >
            <div className="engineering-viewport" data-testid="pose-viewport">
              <LabBoundary>
                <Scene
                  frames={[
                    homogeneous(
                      [
                        [1, 0, 0],
                        [0, 1, 0],
                        [0, 0, 1],
                      ],
                      [0, 0, 0],
                    ),
                    ...m.joints.map((j) => homogeneous(j.basis, j.end)),
                  ]}
                  points={[[0, 0, 0] as Vec3, ...m.joints.map((j) => j.end)]}
                  comparison={homogeneous(r, target.position)}
                  comparisonLabel="Target"
                  selected={group === "Initial seed" ? selected + 1 : 6}
                  visibleFrames={[
                    0,
                    group === "Initial seed" ? selected + 1 : 6,
                    6,
                  ]}
                  view={{
                    camera: "Isometric",
                    projection: "perspective",
                    axes: true,
                    vectors: true,
                    geometry: true,
                    original: false,
                  }}
                />
              </LabBoundary>
            </div>
            <p className="planning-live" data-testid="pose-live">
              Iteration {iteration}/{rows.length - 1}: position{" "}
              {f(row.positionError)} m · orientation {f(row.orientationError)}{" "}
              rad · {row.status}
            </p>
            <CollapsibleControls
              expanded={expanded}
              onToggle={() => setExpanded((x) => !x)}
              kind="pose"
            >
              <label>
                Pose controls
                <select
                  aria-label="Pose control group"
                  value={group}
                  onChange={(e) => {
                    setGroup(e.target.value);
                    setSelected(0);
                  }}
                >
                  {[
                    "Iterations",
                    "Target position",
                    "Target orientation",
                    "Initial seed",
                    "Solver",
                  ].map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
              {group === "Iterations" && (
                <>
                  {param(
                    "Pose solver iteration",
                    iteration,
                    (v) =>
                      time.scrub(rows.length > 1 ? v / (rows.length - 1) : 0),
                    0,
                    Math.max(1, rows.length - 1),
                    1,
                  )}
                  <button onClick={time.toggle}>
                    {time.playing
                      ? "Pause solver iterations"
                      : "Play solver iterations"}
                  </button>
                  <button
                    onClick={() =>
                      time.scrub(
                        Math.min(
                          1,
                          (iteration + 1) / Math.max(1, rows.length - 1),
                        ),
                      )
                    }
                  >
                    Step solver iteration
                  </button>
                </>
              )}
              {(group === "Target position" ||
                group === "Target orientation") && (
                <>
                  <label>
                    Target component
                    <select
                      aria-label="Pose target component"
                      value={selected}
                      onChange={(e) => setSelected(+e.target.value)}
                    >
                      {(group === "Target position"
                        ? ["X", "Y", "Z"]
                        : ["roll", "pitch", "yaw"]
                      ).map((x, i) => (
                        <option key={x} value={i}>
                          {x}
                        </option>
                      ))}
                    </select>
                  </label>
                  {group === "Target position"
                    ? param(
                        `Target ${["X", "Y", "Z"][selected]} (m)`,
                        target.position[selected],
                        (v) =>
                          setTarget({
                            ...target,
                            position: target.position.map((x, i) =>
                              i === selected ? v : x,
                            ) as Vec3,
                          }),
                        -3,
                        3,
                      )
                    : param(
                        `Target ${["roll", "pitch", "yaw"][selected]} (rad)`,
                        target.angles[selected],
                        (v) =>
                          setTarget({
                            ...target,
                            angles: target.angles.map((x, i) =>
                              i === selected ? v : x,
                            ) as Vec3,
                          }),
                        -Math.PI,
                        Math.PI,
                      )}
                </>
              )}
              {group === "Initial seed" && (
                <>
                  <label>
                    Seed joint
                    <select
                      aria-label="Pose seed joint"
                      value={selected}
                      onChange={(e) => setSelected(+e.target.value)}
                    >
                      {seed.map((_, i) => (
                        <option key={i} value={i}>
                          Joint {i + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                  {param(
                    `Seed joint ${selected + 1} (rad)`,
                    seed[selected],
                    (v) =>
                      setSeed(seed.map((x, i) => (i === selected ? v : x))),
                    -settings.jointLimit,
                    settings.jointLimit,
                  )}
                </>
              )}
              {group === "Solver" && (
                <>
                  {param(
                    "Pose damping",
                    settings.damping,
                    (v) => setSettings({ ...settings, damping: v }),
                    0.001,
                    0.3,
                    0.001,
                  )}
                  {param(
                    "Orientation length scale (m/rad)",
                    settings.orientationScale,
                    (v) => setSettings({ ...settings, orientationScale: v }),
                    0.1,
                    2,
                  )}
                </>
              )}
              <button onClick={reset}>Reset pose experiment</button>
            </CollapsibleControls>
          </div>
          <p>{teaching.notice}</p>
          <p>
            <strong>Predict:</strong> At the last accepted iterate, does a small
            position error guarantee aligned target axes? Compare both errors,
            then change only target orientation.
          </p>
          <button
            onClick={() => {
              const q = [0.4, 0.2, 0.3, 0, Math.PI / 2 - 0.5, 0],
                m = serialKinematics("six-axis", q);
              setSeed(q);
              setTarget({
                position: m.tip,
                angles: analyticalEulerJacobian("six-axis", q).angles,
              });
              time.reset();
            }}
          >
            Euler-coordinate singularity preset
          </button>
          <button
            onClick={() => {
              setTarget({ ...target, position: [3, 0, 0] });
              time.scrub(1);
            }}
          >
            Distant unreachable pose preset
          </button>
          <article>
            <h4>Final solver result</h4>
            <p data-testid="pose-final">
              {last.status}; position {f(last.positionError)} m; orientation{" "}
              {f(last.orientationError)} rad; {rows.length - 1} accepted
              iterations.
            </p>
            <p>
              Step multiplier at selected iteration: {row.step}. Pose IK
              iterations are not a timed trajectory. Symmetric joint bounds: ±
              {f(settings.jointLimit)} rad. No collision checks are implied.
            </p>
            <h4>Physical angular motion versus Euler-coordinate change</h4>
            <p data-testid="pose-analytical">
              {analytical.analytical
                ? "Euler analytical map available"
                : "Euler analytical map unavailable: representation singularity"}
              . cos(pitch)={f(analytical.cosPitch)}. The geometric Jacobian and
              rotation remain defined.
            </p>
            <details>
              <summary>Geometric Jacobian · [position; angular] rows</summary>
              <pre>{analytical.geometric.map(vec).join("\n")}</pre>
            </details>
            <details>
              <summary>
                Analytical Jacobian · [position; roll/pitch/yaw] rows
              </summary>
              <pre>
                {analytical.analytical
                  ? analytical.analytical.map(vec).join("\n")
                  : "No unique inverse Euler-rate map at this orientation."}
              </pre>
            </details>
            <details>
              <summary>Actual target rotation and selected joint state</summary>
              <pre>
                R target:{"\n"}
                {r.map(vec).join("\n")}
                {"\n"}q={vec(row.q)} rad
              </pre>
            </details>
          </article>
          <button onClick={() => setStage("Worked reconstruction")}>
            Derive the compatible pose error
          </button>
        </>
      )}
      {stage === "Worked reconstruction" && (
        <article>
          <h3>E · Reconstruct a fixed pose task</h3>
          <ol>
            {teaching.example.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <h3>P · Plain English</h3>
          <p>{teaching.plain}</p>
          <h3>T · Frames, derivatives and units</h3>
          {teaching.technical.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <h3>I · Fundamental insight</h3>
          <p>{teaching.insight}</p>
          <button onClick={() => setStage("Independent evidence")}>
            Calculate an independent pose metric
          </button>
        </article>
      )}
      {stage === "Independent evidence" && (
        <article>
          <h3>M · Independent pose reconstruction</h3>
          <p>
            These two numerical fields assess one reconstruction case. Free-form
            explanation/code remain ungraded; reading and solver convergence do
            not establish mastery or retention.
          </p>
          {!feedback && (
            <>
              <p>{task.prompt}</p>
              <label>
                Rotation error (rad)
                <input
                  aria-label="Pose angle answer"
                  type="number"
                  step="any"
                  value={angle}
                  onChange={(e) => setAngle(e.target.value)}
                />
              </label>
              <label>
                Weighted pose error (m-equivalent)
                <input
                  aria-label="Pose cost answer"
                  type="number"
                  step="any"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                />
              </label>
              <button
                disabled={
                  !ready ||
                  !angle.trim() ||
                  !cost.trim() ||
                  ![Number(angle), Number(cost)].every(Number.isFinite)
                }
                onClick={() => {
                  const a = Number(angle),
                    c = Number(cost),
                    passed =
                      Math.abs(a - task.angle) < 0.005 &&
                      Math.abs(c - task.cost) < 0.005;
                  setBook({
                    ...book,
                    attempts: [
                      ...book.attempts,
                      {
                        at: Date.now(),
                        seed: book.attempts.length,
                        angle: a,
                        cost: c,
                        passed,
                      },
                    ],
                  });
                  setFeedback(
                    `${passed ? "Both relationships verified." : "Needs reconstruction."} Remaining angle ${f(task.angle)} rad; weighted norm ${f(task.cost)} m-equivalent. Subtract angles about this shared axis, convert degrees to radians, scale the angular component, then apply Pythagoras.`,
                  );
                }}
              >
                Check pose reconstruction
              </button>
            </>
          )}
          {feedback && (
            <>
              <p role="status">{feedback}</p>
              <button
                onClick={() => {
                  setFeedback("");
                  setAngle("");
                  setCost("");
                }}
              >
                New pose case
              </button>
            </>
          )}
          <label>
            Explain, diagnose and transfer
            <textarea
              aria-label="Pose explanation"
              rows={4}
              value={book.notes}
              maxLength={16000}
              onChange={(e) => setBook({ ...book, notes: e.target.value })}
            />
          </label>
          <p>
            Explain why an Euler singularity need not be a robot singularity,
            and why a solver failure is not a global infeasibility proof. Saved,
            ungraded.
          </p>
          <label>
            Implementation draft
            <textarea
              aria-label="Pose implementation draft"
              rows={4}
              value={book.draft}
              maxLength={16000}
              onChange={(e) => setBook({ ...book, draft: e.target.value })}
            />
          </label>
          <p>
            Drafts are not executed here. Independently test the residual
            derivative before trusting any implementation.
          </p>
          <p>
            {book.attempts.filter((a) => a.passed).length} verified two-field
            cases; {book.attempts.length} attempts.
          </p>
          <button
            onClick={() => {
              const url = URL.createObjectURL(
                  new Blob([JSON.stringify(book, null, 2)], {
                    type: "application/json",
                  }),
                ),
                a = document.createElement("a");
              a.href = url;
              a.download = "pose-ik-evidence.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Export pose evidence
          </button>
        </article>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
