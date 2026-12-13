"use client";
import { useEffect, useMemo, useState } from "react";
import { coupledTeaching as teaching } from "../lib/coupled-teaching";
import {
  lagrangeDynamics,
  recursiveNewtonEuler,
  initialArmDynamics,
  initialCoupledControl,
  coupledControl,
  type Pair,
} from "../lib/coupled-dynamics";
import {
  emptyDynamics,
  loadDynamics,
  dynamicsKey,
  dynamicsCase,
} from "../lib/dynamics-evidence";
import CollapsibleControls from "./CollapsibleControls";
import SpatialParameter from "./spatial/SpatialParameter";
import { useLabTimeline } from "./spatial/useLabTimeline";
const f = (x: number) => (Math.abs(x) < 1e-10 ? 0 : x).toFixed(5),
  vec = (v: number[]) => `[${v.map(f).join(", ")}]`;
const px = (x: number) => 155 + x * 57,
  py = (y: number) => 140 - y * 57;
export default function CoupledDynamics() {
  const [mode, setMode] = useState<"forces" | "control">("forces"),
    [stage, setStage] = useState("Explore"),
    [p, setP] = useState(initialArmDynamics),
    [q, setQ] = useState<Pair>([0, 0]),
    [qd, setQd] = useState<Pair>([0, 0]),
    [qdd, setQdd] = useState<Pair>([0, 0]),
    [settings, setSettings] = useState(initialCoupledControl),
    [parameter, setParameter] = useState("q1"),
    [expanded, setExpanded] = useState(true),
    [book, setBook] = useState(emptyDynamics),
    [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState(""),
    [answer, setAnswer] = useState(""),
    [feedback, setFeedback] = useState("");
  const time = useLabTimeline();
  useEffect(() => {
    try {
      setBook(loadDynamics(localStorage.getItem(dynamicsKey)));
    } catch {
      setStorageError("Storage unavailable. Export your work.");
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(dynamicsKey, JSON.stringify(book));
      } catch {
        setStorageError("Storage unavailable. Export your work.");
      }
  }, [ready, book]);
  const run = useMemo(() => {
    if (mode !== "control") return { rows: [], error: "" };
    try {
      return { rows: coupledControl({ ...settings, plant: p }), error: "" };
    } catch (e) {
      return {
        rows: [],
        error: e instanceof Error ? e.message : "Simulation unavailable",
      };
    }
  }, [mode, settings, p]);
  const current = run.rows[Math.round(time.time * (run.rows.length - 1))],
    activeQ = current?.q ?? q,
    activeQd = current?.qd ?? qd,
    lagrange = lagrangeDynamics(
      p,
      activeQ,
      activeQd,
      mode === "control" ? [0, 0] : qdd,
    ),
    rne = recursiveNewtonEuler(
      p,
      activeQ,
      activeQd,
      mode === "control" ? [0, 0] : qdd,
    ),
    agreement = Math.hypot(...lagrange.torque.map((x, i) => x - rne.torque[i])),
    tip: Pair = [
      p.l1 * Math.cos(activeQ[0]) + p.l2 * Math.cos(activeQ[0] + activeQ[1]),
      p.l1 * Math.sin(activeQ[0]) + p.l2 * Math.sin(activeQ[0] + activeQ[1]),
    ],
    elbow: Pair = [p.l1 * Math.cos(activeQ[0]), p.l1 * Math.sin(activeQ[0])],
    seed = book.attempts.length,
    task = dynamicsCase(seed),
    peakError = run.rows.length
      ? Math.max(...run.rows.map((r) => Math.hypot(...r.error)))
      : 0;
  const forceScale = Math.min(
    0.035,
    0.8 / Math.max(1e-9, ...rne.links.map((r) => Math.hypot(...r.force))),
  );
  const graphValues = [...settings.target, 0, ...run.rows.flatMap((r) => r.q)],
    graphMin = Math.min(...graphValues) - 0.1,
    graphMax = Math.max(...graphValues) + 0.1;
  const graphY = (value: number) =>
    215 - ((value - graphMin) / (graphMax - graphMin)) * 180;
  const forcePoints = [
    [0, 0],
    elbow,
    tip,
    ...rne.links.flatMap((link) => [
      link.com,
      [
        link.com[0] + link.force[0] * forceScale,
        link.com[1] + link.force[1] * forceScale,
      ],
    ]),
  ];
  const diagramMinX =
      Math.min(0, ...forcePoints.map((point) => px(point[0]))) - 18,
    diagramMinY = Math.min(0, ...forcePoints.map((point) => py(point[1]))) - 18,
    diagramMaxX =
      Math.max(320, ...forcePoints.map((point) => px(point[0]))) + 18,
    diagramMaxY =
      Math.max(250, ...forcePoints.map((point) => py(point[1]))) + 18;
  const specs: Record<
    string,
    {
      label: string;
      value: number;
      min: number;
      max: number;
      change: (v: number) => void;
    }
  > = {};
  for (const [key, label, min, max] of [
    ["m1", "Link 1 mass (kg)", 0.2, 3],
    ["m2", "Link 2 mass (kg)", 0.2, 3],
    ["l1", "Link 1 length (m)", 0.4, 1.5],
    ["l2", "Link 2 length (m)", 0.4, 1.5],
    ["g", "Gravity magnitude (m/s²)", 0, 10],
  ] as const)
    specs[key] = {
      label,
      value: p[key],
      min,
      max,
      change: (v) => setP({ ...p, [key]: v }),
    };
  if (mode === "forces")
    for (const [key, values, set, unit, min, max] of [
      ["q", q, setQ, "rad", -3.14, 3.14],
      ["qd", qd, setQd, "rad/s", -2, 2],
      ["qdd", qdd, setQdd, "rad/s²", -3, 3],
    ] as const)
      for (let i = 0; i < 2; i++)
        specs[`${key}${i + 1}`] = {
          label: `Dynamics joint ${i + 1} ${key} (${unit})`,
          value: values[i],
          min,
          max,
          change: (v) => set(values.map((x, k) => (k === i ? v : x)) as Pair),
        };
  else {
    specs.time = {
      label: "Dynamics time progress",
      value: time.time,
      min: 0,
      max: 1,
      change: time.scrub,
    };
    for (const [key, label, min, max] of [
      ["kp", "Controller Kp (mode-dependent units)", 0, 50],
      ["kd", "Controller Kd (mode-dependent units)", 0, 20],
      ["torqueLimit", "Motor torque limit (N·m)", 1, 50],
    ] as const)
      specs[key] = {
        label,
        value: settings[key],
        min,
        max,
        change: (v) => setSettings({ ...settings, [key]: v }),
      };
  }
  const chosen = specs[parameter]
      ? parameter
      : mode === "control"
        ? "time"
        : "q1",
    control = specs[chosen];
  return (
    <section
      className="engineering-academy planning-academy"
      aria-label="Coupled dynamics and control laboratories"
    >
      <h2>Coupled dynamics & simulated control</h2>
      <nav className="spatial-tabs" aria-label="Dynamics learning stages">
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
              Objective: calculate coupled torques from energy and recursive
              force balance, verify their agreement and explain how model error
              or saturation changes control.
            </p>
            <h3>A · Supporting a downstream load</h3>
            <p>{teaching.analogy}</p>
            <p>
              <strong>Analogy limit:</strong> {teaching.limit}
            </p>
          </article>
          <h3>D · One physical state, two independent derivations</h3>
          <div
            className={`engineering-interaction ${expanded ? "" : "controls-collapsed"}`}
          >
            <div
              className="engineering-viewport"
              data-testid="dynamics-viewport"
            >
              <svg
                viewBox={
                  mode === "forces"
                    ? `${diagramMinX} ${diagramMinY} ${diagramMaxX - diagramMinX} ${diagramMaxY - diagramMinY}`
                    : "0 0 320 250"
                }
                role="img"
                aria-label="Vertical planar two-link arm with centre-of-mass forces or joint tracking response"
              >
                <title>
                  {mode === "forces"
                    ? "COM positions and required force m(a-g)"
                    : "Simulated joint tracking over four seconds"}
                </title>
                <defs>
                  <marker
                    id="coupled-force-arrow"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="4"
                    markerHeight="4"
                    orient="auto-start-reverse"
                  >
                    <path d="M0,0 L10,5 L0,10 z" fill="#dd831c" />
                  </marker>
                </defs>
                {mode === "forces" ? (
                  <>
                    <line
                      x1="20"
                      y1={py(0)}
                      x2="310"
                      y2={py(0)}
                      stroke="#d44453"
                    />
                    <text x="297" y={py(0) - 5}>
                      X
                    </text>
                    <line
                      x1={px(0)}
                      y1="236"
                      x2={px(0)}
                      y2="15"
                      stroke="#30905f"
                    />
                    <text x={px(0) + 4} y="20">
                      Y
                    </text>
                    <polyline
                      points={`${px(0)},${py(0)} ${px(elbow[0])},${py(elbow[1])} ${px(tip[0])},${py(tip[1])}`}
                      stroke="#139e9a"
                      strokeWidth="6"
                      fill="none"
                    />
                    {rne.links.map((r, i) => (
                      <g key={i}>
                        <circle
                          cx={px(r.com[0])}
                          cy={py(r.com[1])}
                          r="5"
                          fill="#8052c4"
                        />
                        <text x={px(r.com[0]) - 16} y={py(r.com[1]) + 18}>
                          COM{i + 1}
                        </text>
                        <line
                          x1={px(r.com[0])}
                          y1={py(r.com[1])}
                          x2={px(r.com[0] + r.force[0] * forceScale)}
                          y2={py(r.com[1] + r.force[1] * forceScale)}
                          stroke="#dd831c"
                          strokeWidth="3"
                          markerEnd="url(#coupled-force-arrow)"
                        />
                        <text
                          x={px(r.com[0]) + 4}
                          y={py(r.com[1] + r.force[1] * forceScale) - 5}
                        >
                          F{i + 1}
                        </text>
                      </g>
                    ))}
                    <text x="8" y="18">
                      World XY · gravity -Y
                    </text>
                    <text x="8" y="240">
                      Force arrows × {forceScale.toFixed(4)} m/N
                    </text>
                  </>
                ) : (
                  <>
                    {[0, 1].map((i) => (
                      <g key={i}>
                        <line
                          x1="35"
                          y1={graphY(settings.target[i])}
                          x2="300"
                          y2={graphY(settings.target[i])}
                          stroke={i ? "#dd831c" : "#8052c4"}
                          strokeDasharray="4 4"
                        />
                        <polyline
                          fill="none"
                          stroke={i ? "#dd831c" : "#8052c4"}
                          strokeWidth="2"
                          points={run.rows
                            .filter((_, k) => k % 5 === 0)
                            .map(
                              (r) =>
                                `${35 + (r.t / settings.seconds) * 265},${graphY(r.q[i])}`,
                            )
                            .join(" ")}
                        />
                      </g>
                    ))}
                    <line
                      x1={35 + time.time * 265}
                      y1="25"
                      x2={35 + time.time * 265}
                      y2="220"
                      stroke="#20314f"
                    />
                    <text x="8" y="15">
                      Joint angle (rad) · purple q1, orange q2
                    </text>
                    <text x="4" y="35">
                      {graphMax.toFixed(2)}
                    </text>
                    <text x="4" y="215">
                      {graphMin.toFixed(2)}
                    </text>
                    <text x="35" y="238">
                      0 s
                    </text>
                    <text x="280" y="238">
                      4 s
                    </text>
                  </>
                )}
              </svg>
            </div>
            <p className="planning-live" data-testid="dynamics-live">
              {mode === "forces"
                ? `Lagrange τ ${vec(lagrange.torque)} N·m · RNE difference ${agreement.toExponential(2)}`
                : current
                  ? `t=${f(current.t)} s; q=${vec(current.q)} rad; applied τ=${vec(current.torque)} N·m${current.saturated ? " · SATURATED" : ""}`
                  : run.error}
            </p>
            <CollapsibleControls
              kind="dynamics"
              expanded={expanded}
              onToggle={() => setExpanded((x) => !x)}
            >
              <div className="planning-selects">
                <label>
                  Experiment
                  <select
                    aria-label="Dynamics experiment"
                    value={mode}
                    onChange={(e) => {
                      setMode(e.target.value as "forces" | "control");
                      setParameter(
                        e.target.value === "control" ? "time" : "q1",
                      );
                      time.reset();
                    }}
                  >
                    <option value="forces">Lagrange / Newton–Euler</option>
                    <option value="control">Coupled feedback control</option>
                  </select>
                </label>
                <label>
                  Parameter
                  <select
                    aria-label="Dynamics parameter"
                    value={chosen}
                    onChange={(e) => setParameter(e.target.value)}
                  >
                    {Object.entries(specs).map(([key, s]) => (
                      <option key={key} value={key}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <SpatialParameter
                label={control.label}
                inputLabel={control.label}
                sliderLabel={`${control.label} slider`}
                min={control.min}
                max={control.max}
                value={control.value}
                step={0.01}
                onChange={control.change}
              />
              {mode === "control" && (
                <>
                  <label>
                    Control law
                    <select
                      aria-label="Coupled control law"
                      value={settings.mode}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          mode: e.target.value as typeof settings.mode,
                        })
                      }
                    >
                      <option value="pd">PD torque</option>
                      <option value="gravity">PD + model gravity</option>
                      <option value="computed">Computed torque</option>
                    </select>
                  </label>
                  <button onClick={time.toggle}>
                    {time.playing
                      ? "Pause coupled response"
                      : "Play coupled response"}
                  </button>
                  <button
                    onClick={() =>
                      setSettings({ ...settings, model: { ...p } })
                    }
                  >
                    Match controller model to plant
                  </button>
                </>
              )}
              <button
                onClick={() => {
                  setP(initialArmDynamics());
                  setQ([0, 0]);
                  setQd([0, 0]);
                  setQdd([0, 0]);
                  setSettings(initialCoupledControl());
                  time.reset();
                }}
              >
                Reset coupled experiment
              </button>
            </CollapsibleControls>
          </div>
          <p>{teaching.notice}</p>
          <p>
            <strong>Predict before changing:</strong> Double only link 2 mass.
            Which joint holding torques change? Then set gravity to zero and
            accelerate only the shoulder: does elbow torque vanish?
          </p>
          {mode === "forces" ? (
            <article>
              <h4>Expose both algorithms</h4>
              <p>Mass matrix (kg·m²): {lagrange.mass.map(vec).join("; ")}</p>
              <p data-testid="dynamics-terms">
                Inertial {vec(lagrange.inertial)}; velocity bias{" "}
                {vec(lagrange.velocity)}; gravity {vec(lagrange.gravity)} N·m.
              </p>
              <p>
                Kinetic energy {f(lagrange.kinetic)} J; potential energy{" "}
                {f(lagrange.potential)} J (zero at horizontal COM heights).
              </p>
              <div className="planning-table">
                <table aria-label="Recursive Newton Euler passes">
                  <thead>
                    <tr>
                      <th>Link</th>
                      <th>omega (rad/s)</th>
                      <th>alpha (rad/s²)</th>
                      <th>COM a (m/s²)</th>
                      <th>Local required F (N)</th>
                      <th>Transmitted F (N)</th>
                      <th>Joint moment (N·m)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rne.links.map((r, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td>{f(r.omega)}</td>
                        <td>{f(r.alpha)}</td>
                        <td>{vec(r.acceleration)}</td>
                        <td>{vec(r.force)}</td>
                        <td>{vec(r.transmittedForce)}</td>
                        <td>{f(r.transmittedMoment)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          ) : (
            <article>
              <h4>Sampled tracking diagnostics</h4>
              <p data-testid="coupled-control-summary">
                Final error {vec(run.rows.at(-1)?.error ?? [])} rad; peak error
                norm {f(peakError)} rad;{" "}
                {run.rows.filter((r) => r.saturated).length} saturated samples;
                dt={settings.dt} s.
              </p>
              <p>
                Plant masses {vec([p.m1, p.m2])} kg; controller model masses{" "}
                {vec([settings.model.m1, settings.model.m2])} kg. Desired q=
                {vec(settings.target)} rad. Dashed lines are references, not
                measured output. PD gain units differ from computed-torque
                acceleration gain units; see the derivation.
              </p>
              {run.error && <p role="alert">{run.error}</p>}
            </article>
          )}
          <button onClick={() => setStage("Worked reconstruction")}>
            Derive the coupled relationship
          </button>
        </>
      )}
      {stage === "Worked reconstruction" && (
        <article>
          <h3>E · A reproducible fixed example</h3>
          <ol>
            {teaching.example.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <h3>P · Plain English</h3>
          <p>{teaching.plain}</p>
          <h3>T · Read every term</h3>
          {teaching.technical.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <h3>I · Fundamental insight</h3>
          <p>{teaching.insight}</p>
          <button onClick={() => setStage("Independent evidence")}>
            Reconstruct an unfamiliar load case
          </button>
        </article>
      )}
      {stage === "Independent evidence" && (
        <article>
          <h3>M · Independent load reconstruction</h3>
          <p>
            Compute with units before viewing feedback. This is numerical
            evidence, not a semantic proof grade or delayed-retention result.
          </p>
          {!feedback && (
            <>
              <p>{task.prompt}</p>
              <label>
                Shoulder holding torque (N·m)
                <input
                  aria-label="Coupled torque answer"
                  type="number"
                  step="any"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                />
              </label>
              <button
                disabled={
                  !ready || !answer.trim() || !Number.isFinite(Number(answer))
                }
                onClick={() => {
                  const value = Number(answer),
                    passed = Math.abs(value - task.expected) < 0.005;
                  setBook({
                    ...book,
                    attempts: [
                      ...book.attempts,
                      {
                        at: Date.now(),
                        seed,
                        expected: task.expected,
                        answer: value,
                        passed,
                      },
                    ],
                  });
                  setFeedback(
                    `${passed ? "Case verified." : "Needs reconstruction."} Reference ${f(task.expected)} N·m. ${task.reason}`,
                  );
                }}
              >
                Check coupled torque
              </button>
            </>
          )}
          {feedback && (
            <>
              <p role="status">{feedback}</p>
              <button
                onClick={() => {
                  setFeedback("");
                  setAnswer("");
                }}
              >
                New coupled case
              </button>
            </>
          )}
          <label>
            Predict, observe and explain
            <textarea
              aria-label="Coupled dynamics explanation"
              rows={4}
              maxLength={16000}
              value={book.notes}
              onChange={(e) => setBook({ ...book, notes: e.target.value })}
            />
          </label>
          <p>
            Explain a torque sign, the upstream effect and a special case.
            Saved, ungraded.
          </p>
          <label>
            Implementation and fault diagnosis
            <textarea
              aria-label="Coupled dynamics code draft"
              rows={4}
              maxLength={16000}
              value={book.draft}
              onChange={(e) => setBook({ ...book, draft: e.target.value })}
            />
          </label>
          <p>
            Drafts are never executed here. Diagnose a missing child-force lever
            arm and describe an independent regression test.
          </p>
          <p>
            {book.attempts.filter((a) => a.passed).length} verified cases;{" "}
            {book.attempts.length} attempts.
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
              a.download = "coupled-dynamics-evidence.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Export coupled evidence
          </button>
        </article>
      )}
      {storageError && <p role="alert">{storageError}</p>}
    </section>
  );
}
