"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import {
  planningIds,
  planningLessons,
  type PlanningLab,
} from "../../lib/planning-lessons";
import {
  dhChain,
  initialDH,
  productOfExponentials,
  workspace,
  initialWorkspace,
  initialPlan,
  validatePlan,
  planSample,
  position4,
  type DHConvention,
  type PlanSettings,
  type WorkspaceSettings,
} from "../../lib/planning";
import { homogeneous } from "../../lib/advanced-spatial";
import {
  mechanisms,
  mechanismIds,
  serialKinematics,
  type Mechanism,
} from "../../lib/engineering";
import { norm3, sub3, type Vec3 } from "../../lib/spatial";
import {
  emptyPlanning,
  loadPlanning,
  planningKey,
  planningCase,
} from "../../lib/planning-evidence";
import SpatialParameter from "../spatial/SpatialParameter";
import CollapsibleControls from "../CollapsibleControls";
import LabBoundary from "../LabBoundary";
import { useLabTimeline } from "../spatial/useLabTimeline";
import type { SpatialView } from "../spatial/SpatialScene";
const ChainScene = dynamic(() => import("./ChainScene"), { ssr: false });
const f = (x: number) => (Math.abs(x) < 1e-10 ? 0 : x).toFixed(5);
const vector = (v: number[]) => `[${v.map(f).join(", ")}]`;
const px = (x: number) => 160 + 48 * x,
  py = (y: number) => 125 - 48 * y;
const coords = (p: number[]) => `${px(p[0])},${py(p[1])}`;
function PlanDiagram({ s, u }: { s: PlanSettings; u: number }) {
  const validation = useMemo(() => validatePlan(s), [s]),
    sample = planSample(s, u);
  return (
    <svg
      viewBox="0 0 320 250"
      role="img"
      aria-label="Planar arm with sampled tool path, invalid waypoints and disk obstacle"
    >
      <title>World XY tool path and arm at selected time</title>
      <line x1="25" y1={py(0)} x2="300" y2={py(0)} stroke="#d44453" />
      <text x="290" y={py(0) - 5}>
        X
      </text>
      <line x1={px(0)} y1="230" x2={px(0)} y2="15" stroke="#30905f" />
      <text x={px(0) + 4} y="20">
        Y
      </text>
      {[Math.abs(s.l1 - s.l2), s.l1 + s.l2].map((r) => (
        <circle
          key={r}
          cx={px(0)}
          cy={py(0)}
          r={r * 48}
          fill="none"
          stroke="#bdc9d9"
          strokeDasharray="3 3"
        />
      ))}
      {s.obstacle.enabled && (
        <circle
          cx={px(s.obstacle.x)}
          cy={py(s.obstacle.y)}
          r={s.obstacle.radius * 48}
          fill="#e9a16e"
          stroke="#9d4c18"
        />
      )}
      {validation.samples.map((r, i) =>
        r.valid ? (
          <circle
            key={i}
            cx={px(r.tip[0])}
            cy={py(r.tip[1])}
            r="1.6"
            fill={r.issues.length ? "#cc3344" : "#8052c4"}
          />
        ) : (
          <path
            key={i}
            d={`M${px(r.desired[0]) - 2},${py(r.desired[1]) - 2}l4,4m0,-4l-4,4`}
            stroke="#cc3344"
          />
        ),
      )}
      {sample.valid ? (
        <>
          <polyline
            points={`${coords([0, 0])} ${coords(sample.elbow)} ${coords(sample.tip)}`}
            fill="none"
            stroke="#139e9a"
            strokeWidth="6"
          />
          <circle
            cx={px(sample.elbow[0])}
            cy={py(sample.elbow[1])}
            r="5"
            fill="#c99315"
          />
          <circle
            cx={px(sample.tip[0])}
            cy={py(sample.tip[1])}
            r="5"
            fill="#139e9a"
          />
          <text x="8" y="243">
            Tool {vector(sample.tip.slice(0, 2))} m
          </text>
        </>
      ) : (
        <>
          <circle
            cx={px(sample.desired[0])}
            cy={py(sample.desired[1])}
            r="6"
            fill="none"
            stroke="#cc3344"
          />
          <text x="8" y="243">
            No arm pose: rejected waypoint
          </text>
        </>
      )}
      <text x="8" y="16">
        World XY · lengths in metres
      </text>
    </svg>
  );
}
function WorkspaceDiagram({ s }: { s: WorkspaceSettings }) {
  const result = workspace(s),
    dots = [];
  for (let i = -24; i <= 24; i++)
    for (let j = -21; j <= 21; j++) {
      const x = i / 10,
        y = j / 10,
        r = workspace({ ...s, x, y });
      if (r.reachable)
        dots.push(
          <circle
            key={`${i},${j}`}
            cx={px(x)}
            cy={py(y)}
            r="2"
            fill={r.dexterous ? "#33a38e" : "#c8addf"}
          />,
        );
    }
  const q = result.branches[0],
    elbow = q ? [s.l1 * Math.cos(q[0]), s.l1 * Math.sin(q[0])] : null;
  return (
    <svg
      viewBox="0 0 320 250"
      role="img"
      aria-label="Planar 3R reachable and dexterous workspace with requested tool direction and wrist"
    >
      <title>Tool target and wrist offset against planar reach regions</title>
      {dots}
      <line x1="20" y1={py(0)} x2="300" y2={py(0)} stroke="#d44453" />
      <text x="291" y={py(0) - 4}>
        X
      </text>
      <line x1={px(0)} y1="230" x2={px(0)} y2="15" stroke="#30905f" />
      <text x={px(0) + 4} y="20">
        Y
      </text>
      {elbow && (
        <polyline
          points={`${coords([0, 0])} ${coords(elbow)} ${coords(result.wrist)} ${coords([s.x, s.y])}`}
          fill="none"
          stroke="#176c6b"
          strokeWidth="4"
        />
      )}
      <circle
        cx={px(result.wrist[0])}
        cy={py(result.wrist[1])}
        r="5"
        fill="#8052c4"
      />
      <text x={px(result.wrist[0]) + 5} y={py(result.wrist[1]) - 6}>
        Wrist
      </text>
      <line
        x1={px(result.wrist[0])}
        y1={py(result.wrist[1])}
        x2={px(s.x)}
        y2={py(s.y)}
        stroke="#dd831c"
        strokeWidth="4"
      />
      <circle cx={px(s.x)} cy={py(s.y)} r="5" fill="#cc3344" />
      <text x={px(s.x) + 5} y={py(s.y) + 14}>
        Tool
      </text>
      <text x="8" y="16">
        World XY · metres
      </text>
    </svg>
  );
}
export default function PlanningAcademy() {
  const [lab, setLab] = useState<PlanningLab>("dh"),
    [stage, setStage] = useState("Explore"),
    [rows, setRows] = useState(initialDH),
    [q, setQ] = useState([0.4, 0.6, -0.5]),
    [row, setRow] = useState(0),
    [convention, setConvention] = useState<DHConvention>("standard"),
    [quantity, setQuantity] = useState("joint"),
    [model, setModel] = useState<Mechanism>("six-axis"),
    [joint, setJoint] = useState(0),
    [poeQ, setPoeQ] = useState([...mechanisms["six-axis"].home]),
    [ws, setWs] = useState(initialWorkspace),
    [plan, setPlan] = useState(initialPlan),
    [group, setGroup] = useState("Time"),
    [expanded, setExpanded] = useState(true),
    [view, setView] = useState<SpatialView>({
      camera: "Isometric",
      projection: "perspective",
      axes: true,
      vectors: true,
      geometry: true,
      original: false,
    }),
    [book, setBook] = useState(emptyPlanning),
    [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState(""),
    [answer, setAnswer] = useState(""),
    [feedback, setFeedback] = useState("");
  const timeline = useLabTimeline(),
    lesson = planningLessons[lab],
    dh = dhChain(rows, q, convention),
    carried = serialKinematics(model, poeQ),
    poe = productOfExponentials(model, poeQ),
    w = workspace(ws),
    validation = useMemo(() => validatePlan(plan), [plan]),
    sample = planSample(plan, timeline.time),
    seed = book.attempts.filter((a) => a.lab === lab).length,
    task = planningCase(lab, seed);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("lab");
    if (planningIds.includes(id as PlanningLab)) setLab(id as PlanningLab);
    try {
      setBook(loadPlanning(localStorage.getItem(planningKey)));
    } catch {
      setStorageError(
        "Storage could not be read. Export to preserve new work.",
      );
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(planningKey, JSON.stringify(book));
      } catch {
        setStorageError(
          "Browser storage is unavailable. Export to preserve your work.",
        );
      }
  }, [book, ready]);
  function choose(id: PlanningLab) {
    setLab(id);
    setStage("Explore");
    timeline.reset();
    setFeedback("");
    setAnswer("");
  }
  const parameter = (
    label: string,
    value: number,
    onChange: (v: number) => void,
    min: number,
    max: number,
    step = 0.01,
  ) => (
    <SpatialParameter
      label={label}
      inputLabel={label}
      sliderLabel={`${label} slider`}
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={onChange}
    />
  );
  const changeWs = (key: keyof WorkspaceSettings, value: number) =>
    setWs({ ...ws, [key]: value });
  function reset() {
    setRows(initialDH());
    setQ([0.4, 0.6, -0.5]);
    setRow(0);
    setConvention("standard");
    setQuantity("joint");
    setPoeQ([...mechanisms[model].home]);
    setJoint(0);
    setWs(initialWorkspace());
    setPlan(initialPlan());
    timeline.reset();
  }
  function download() {
    const a = document.createElement("a"),
      url = URL.createObjectURL(
        new Blob([JSON.stringify(book, null, 2)], { type: "application/json" }),
      );
    a.href = url;
    a.download = "planning-evidence.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section
      className="engineering-academy planning-academy"
      aria-label="Kinematic modelling and trajectory laboratories"
    >
      <h2>Kinematic modelling & motion planning</h2>
      <label>
        Planning laboratory
        <select
          aria-label="Planning laboratory"
          value={lab}
          onChange={(e) => choose(e.target.value as PlanningLab)}
        >
          {planningIds.map((id) => (
            <option key={id} value={id}>
              {planningLessons[id].title}
            </option>
          ))}
        </select>
      </label>
      <h3>{lesson.title}</h3>
      <nav className="spatial-tabs" aria-label="Planning learning stages">
        {["Explore", "Worked reconstruction", "Independent evidence"].map(
          (s) => (
            <button
              key={s}
              className={stage === s ? "active" : ""}
              onClick={() => {
                setStage(s);
                timeline.setPlaying(false);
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
            <p>{lesson.why}</p>
            <p>
              Objective: reconstruct the worked relationship, predict a changed
              case and diagnose one failure independently.{" "}
              <a href={`/?lesson=${lesson.course}`}>
                Review supporting course material
              </a>
              .
            </p>
            <h3>A · A familiar starting point</h3>
            <p>{lesson.analogy}</p>
            <p>
              <strong>Analogy limit:</strong> {lesson.limit}
            </p>
          </article>
          <h3>D · Change the cause, inspect the relationship</h3>
          <div
            className={`engineering-interaction ${expanded ? "" : "controls-collapsed"}`}
          >
            <div
              className="engineering-viewport"
              data-testid="planning-viewport"
            >
              {lab === "workspace" ? (
                <WorkspaceDiagram s={ws} />
              ) : lab === "trajectory" ? (
                <PlanDiagram s={plan} u={timeline.time} />
              ) : (
                <LabBoundary>
                  <ChainScene
                    frames={
                      lab === "dh"
                        ? dh.frames
                        : [
                            homogeneous(
                              [
                                [1, 0, 0],
                                [0, 1, 0],
                                [0, 0, 1],
                              ],
                              [0, 0, 0],
                            ),
                            ...carried.joints.map((j) =>
                              homogeneous(j.basis, j.end),
                            ),
                          ]
                    }
                    points={
                      lab === "dh"
                        ? dh.stages.map((s) => position4(s.matrix))
                        : [
                            [0, 0, 0] as Vec3,
                            ...carried.joints.map((j) => j.end),
                          ]
                    }
                    comparison={lab === "poe" ? poe.matrix : undefined}
                    selected={lab === "dh" ? row + 1 : joint + 1}
                    view={view}
                  />
                </LabBoundary>
              )}
            </div>
            <p
              className="planning-live"
              data-testid="planning-live"
              aria-live="polite"
            >
              {lab === "dh"
                ? `Tool ${vector(dh.tip)} m · ${convention}`
                : lab === "poe"
                  ? `POE / carried position difference ${norm3(sub3(position4(poe.matrix), carried.tip)).toExponential(2)} m`
                  : lab === "workspace"
                    ? `Position ${w.reachable ? "reachable" : "unreachable"}; chosen direction ${w.oriented ? "feasible" : "infeasible"}; all planar directions ${w.dexterous ? "feasible" : "not feasible"}`
                    : sample.valid
                      ? `q ${vector(sample.q)} rad · q̇ ${vector(sample.qd)} rad/s`
                      : sample.issue}
            </p>
            <CollapsibleControls
              expanded={expanded}
              onToggle={() => setExpanded((x) => !x)}
              kind="planning"
            >
              {lab === "dh" && (
                <>
                  <div className="planning-selects">
                    <label>
                      Convention
                      <select
                        aria-label="DH convention"
                        value={convention}
                        onChange={(e) =>
                          setConvention(e.target.value as DHConvention)
                        }
                      >
                        <option value="standard">Standard DH</option>
                        <option value="modified">Craig modified DH</option>
                      </select>
                    </label>
                    <label>
                      Row
                      <select
                        aria-label="DH row"
                        value={row}
                        onChange={(e) => setRow(+e.target.value)}
                      >
                        {rows.map((_, i) => (
                          <option key={i} value={i}>
                            {i + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Parameter
                      <select
                        aria-label="DH parameter"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                      >
                        {["joint", "a", "alpha", "d", "theta"].map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {parameter(
                    quantity === "joint"
                      ? `DH joint ${row + 1} (${rows[row].kind === "R" ? "rad" : "m"})`
                      : `DH ${quantity} (${["a", "d"].includes(quantity) ? "m" : "rad"})`,
                    quantity === "joint" ? q[row] : rows[row][quantity as "a"],
                    (value) => {
                      if (quantity === "joint")
                        setQ(q.map((x, i) => (i === row ? value : x)));
                      else
                        setRows(
                          rows.map((x, i) =>
                            i === row ? { ...x, [quantity]: value } : x,
                          ),
                        );
                    },
                    -3.14,
                    3.14,
                  )}
                  <label>
                    Joint type
                    <select
                      aria-label="DH joint type"
                      value={rows[row].kind}
                      onChange={(e) => {
                        setRows(
                          rows.map((x, i) =>
                            i === row
                              ? { ...x, kind: e.target.value as "R" | "P" }
                              : x,
                          ),
                        );
                        setQ(q.map((x, i) => (i === row ? 0 : x)));
                      }}
                    >
                      <option value="R">Revolute</option>
                      <option value="P">Prismatic</option>
                    </select>
                  </label>
                </>
              )}
              {lab === "poe" && (
                <>
                  <div className="planning-selects">
                    <label>
                      Mechanism
                      <select
                        aria-label="POE mechanism"
                        value={model}
                        onChange={(e) => {
                          const m = e.target.value as Mechanism;
                          setModel(m);
                          setPoeQ([...mechanisms[m].home]);
                          setJoint(0);
                        }}
                      >
                        {mechanismIds.map((id) => (
                          <option key={id} value={id}>
                            {mechanisms[id].title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Joint
                      <select
                        aria-label="POE joint"
                        value={joint}
                        onChange={(e) => setJoint(+e.target.value)}
                      >
                        {poeQ.map((_, i) => (
                          <option key={i} value={i}>
                            {i + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {parameter(
                    `POE joint ${joint + 1} (${mechanisms[model].joints[joint].kind === "R" ? "rad" : "m"})`,
                    poeQ[joint],
                    (value) =>
                      setPoeQ(poeQ.map((x, i) => (i === joint ? value : x))),
                    -3.14,
                    3.14,
                  )}
                </>
              )}
              {lab === "workspace" && (
                <>
                  <label>
                    Workspace parameter
                    <select
                      aria-label="Workspace parameter"
                      value={quantity in ws ? quantity : "x"}
                      onChange={(e) => setQuantity(e.target.value)}
                    >
                      {Object.keys(ws).map((key) => (
                        <option key={key}>{key}</option>
                      ))}
                    </select>
                  </label>
                  {(() => {
                    const key = (
                      quantity in ws ? quantity : "x"
                    ) as keyof WorkspaceSettings;
                    return parameter(
                      `Workspace ${key} (${key === "phi" ? "rad" : "m"})`,
                      ws[key],
                      (v) => changeWs(key, v),
                      ["l1", "l2"].includes(key)
                        ? 0.2
                        : key === "tool"
                          ? 0
                          : -3.14,
                      key === "phi" ? 3.14 : 2.5,
                    );
                  })()}
                  <button
                    onClick={() => {
                      setWs({ ...initialWorkspace(), x: 2.2, y: 0 });
                      setQuantity("phi");
                    }}
                  >
                    Reach without every orientation
                  </button>
                </>
              )}
              {lab === "trajectory" && (
                <>
                  <div className="planning-selects">
                    <label>
                      Path space
                      <select
                        aria-label="Trajectory space"
                        value={plan.space}
                        onChange={(e) => {
                          setPlan({
                            ...plan,
                            space: e.target.value as PlanSettings["space"],
                          });
                          timeline.setPlaying(false);
                        }}
                      >
                        <option value="joint">Joint</option>
                        <option value="cartesian">Cartesian</option>
                      </select>
                    </label>
                    <label>
                      Control group
                      <select
                        aria-label="Planning control group"
                        value={group}
                        onChange={(e) => setGroup(e.target.value)}
                      >
                        {["Time", "Endpoints", "Limits", "Obstacle"].map(
                          (g) => (
                            <option key={g}>{g}</option>
                          ),
                        )}
                      </select>
                    </label>
                  </div>
                  {group === "Time" && (
                    <>
                      {parameter(
                        "Trajectory progress",
                        timeline.time,
                        timeline.scrub,
                        0,
                        1,
                        0.001,
                      )}
                      {parameter(
                        "Trajectory duration (s)",
                        plan.duration,
                        (v) => setPlan({ ...plan, duration: v }),
                        0.2,
                        15,
                      )}
                      <button onClick={timeline.toggle}>
                        {timeline.playing
                          ? "Pause trajectory"
                          : "Play trajectory"}
                      </button>
                      <button
                        onClick={() => timeline.scrub(timeline.time + 0.01)}
                      >
                        Step trajectory
                      </button>
                      <label>
                        Timing order
                        <select
                          aria-label="Trajectory timing"
                          value={plan.order}
                          onChange={(e) =>
                            setPlan({
                              ...plan,
                              order: e.target.value as PlanSettings["order"],
                            })
                          }
                        >
                          <option value="cubic">Cubic</option>
                          <option value="quintic">Quintic</option>
                        </select>
                      </label>
                    </>
                  )}
                  {group === "Endpoints" && (
                    <>
                      {parameter(
                        "Goal shoulder (rad)",
                        plan.end[0],
                        (v) => setPlan({ ...plan, end: [v, plan.end[1]] }),
                        -3.14,
                        3.14,
                      )}
                      {parameter(
                        "Goal elbow (rad)",
                        plan.end[1],
                        (v) => setPlan({ ...plan, end: [plan.end[0], v] }),
                        -3.14,
                        3.14,
                      )}
                      <button
                        onClick={() => {
                          setPlan({
                            ...initialPlan(),
                            end: [Math.PI, 0.7],
                            space: "cartesian",
                          });
                          timeline.scrub(0.5);
                          setGroup("Time");
                        }}
                      >
                        Inner-hole crossing preset
                      </button>
                    </>
                  )}
                  {group === "Limits" && (
                    <>
                      {(
                        [
                          ["rateLimit", "Joint rate limit (rad/s)", 0.1, 10],
                          [
                            "accelerationLimit",
                            "Joint acceleration limit (rad/s²)",
                            0.1,
                            20,
                          ],
                          [
                            "jointLimit",
                            "Joint position limit (rad)",
                            0.1,
                            6.3,
                          ],
                        ] as const
                      ).map(([key, label, min, max]) => (
                        <div key={key}>
                          {parameter(
                            label,
                            plan[key],
                            (v) => setPlan({ ...plan, [key]: v }),
                            min,
                            max,
                          )}
                        </div>
                      ))}
                    </>
                  )}
                  {group === "Obstacle" && (
                    <>
                      <label>
                        <input
                          type="checkbox"
                          aria-label="Enable disk obstacle"
                          checked={plan.obstacle.enabled}
                          onChange={(e) =>
                            setPlan({
                              ...plan,
                              obstacle: {
                                ...plan.obstacle,
                                enabled: e.target.checked,
                              },
                            })
                          }
                        />
                        Enable disk obstacle
                      </label>
                      {parameter(
                        "Obstacle X (m)",
                        plan.obstacle.x,
                        (v) =>
                          setPlan({
                            ...plan,
                            obstacle: { ...plan.obstacle, x: v },
                          }),
                        -2,
                        2,
                      )}
                      {parameter(
                        "Obstacle Y (m)",
                        plan.obstacle.y,
                        (v) =>
                          setPlan({
                            ...plan,
                            obstacle: { ...plan.obstacle, y: v },
                          }),
                        -2,
                        2,
                      )}
                    </>
                  )}
                </>
              )}
              <button onClick={reset}>Reset planning experiment</button>
            </CollapsibleControls>
          </div>
          <p>{lesson.notice}</p>
          <p>
            <strong>Predict and change:</strong> {lesson.prediction}
          </p>
          {lab === "dh" && (
            <>
              <p>
                Rows use a/alpha with the selected convention's indexing;
                changing convention preserves numbers, not physical frame
                assignment.
              </p>
              <div className="planning-table">
                <table aria-label="DH parameter table">
                  <thead>
                    <tr>
                      <th>Row</th>
                      <th>Kind</th>
                      <th>a (m)</th>
                      <th>alpha (rad)</th>
                      <th>d (m)</th>
                      <th>theta offset (rad)</th>
                      <th>q (SI)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td>{r.kind}</td>
                        <td>{f(r.a)}</td>
                        <td>{f(r.alpha)}</td>
                        <td>{f(r.d)}</td>
                        <td>{f(r.theta)}</td>
                        <td>{f(q[i])}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                {convention === "standard"
                  ? "Rz(theta) Tz(d) Tx(a) Rx(alpha)"
                  : "Tx(a_prev) Rx(alpha_prev) Rz(theta) Tz(d)"}
              </p>
            </>
          )}
          {lab === "poe" && (
            <>
              <h4>Fixed home screws [omega; v]</h4>
              {poe.screws.map((s, i) => (
                <p key={i}>
                  S{i + 1}: {vector([...s.omega, ...s.v])}
                </p>
              ))}
              <details>
                <summary>Home tool map M</summary>
                <pre>{poe.home.map(vector).join("\n")}</pre>
              </details>
            </>
          )}
          {["dh", "poe"].includes(lab) && (
            <>
              <label>
                Camera
                <select
                  aria-label="Planning camera"
                  value={view.camera}
                  onChange={(e) =>
                    setView({
                      ...view,
                      camera: e.target.value as SpatialView["camera"],
                    })
                  }
                >
                  {["Isometric", "Top", "Front", "Side"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <details>
                <summary>Live world-to-tool matrix</summary>
                <pre data-testid="planning-matrix">
                  {(lab === "dh" ? dh.matrix : poe.matrix)
                    .map(vector)
                    .join("\n")}
                </pre>
              </details>
            </>
          )}
          {lab === "workspace" && (
            <article>
              <h4>Exact planar task diagnostics</h4>
              <p>
                Teal: every planar orientation. Purple: some planar orientation.
                The map assumes unlimited joints and no collision.
              </p>
              <p data-testid="workspace-radius">
                Wrist {vector(w.wrist)} m; radius {f(w.r)} m; allowed wrist
                interval [{f(w.inner)}, {f(w.outer)}] m.
              </p>
              {w.branches.map((b, i) => (
                <p key={i}>
                  Branch {i + 1}: q={vector(b)} rad
                </p>
              ))}
            </article>
          )}
          {lab === "trajectory" && (
            <article>
              <h4>Sampled validation · 201 states</h4>
              <p data-testid="planning-validation">
                {validation.passed
                  ? "All sampled checks passed"
                  : `${validation.failures.length} sampled violations`}
                . Peak joint rate {f(validation.peakRate)} rad/s; peak
                acceleration {f(validation.peakAcceleration)} rad/s².
              </p>
              {sample.valid && (
                <p data-testid="planning-derivatives">
                  q̇={vector(sample.qd)} rad/s; q̈={vector(sample.qdd)} rad/s²;
                  tool velocity={vector(sample.velocity)} m/s.
                </p>
              )}
              <p>
                Zero-thickness links; no swept-volume guarantee. Cartesian mode
                preserves the starting elbow branch and targets the goal
                position.
              </p>
              {validation.failures.length > 0 && (
                <details>
                  <summary>Inspect sampled failures</summary>
                  <ul>
                    {validation.failures.slice(0, 40).map((r, i) => (
                      <li key={i}>
                        u={r.u.toFixed(3)}: {r.issue}
                      </li>
                    ))}
                  </ul>
                  <p>
                    {validation.failures.length > 40
                      ? "Showing the first 40 violations."
                      : "All violations shown."}
                  </p>
                </details>
              )}
            </article>
          )}
          <button onClick={() => setStage("Worked reconstruction")}>
            Reconstruct the worked example
          </button>
        </>
      )}
      {stage === "Worked reconstruction" && (
        <article>
          <h3>E · Work every conceptual bridge</h3>
          <p>
            This is the fixed worked case; changing explorer controls does not
            change these numbers.
          </p>
          <ol>
            {lesson.example.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <h3>P · Plain English</h3>
          <p>{lesson.plain}</p>
          <h3>T · Definition, units and limits</h3>
          {lesson.technical.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <h3>I · Fundamental insight</h3>
          <p>{lesson.insight}</p>
          <p>
            <strong>Diagnose:</strong> {lesson.diagnosis}
          </p>
          <button onClick={() => setStage("Explore")}>
            Return to causal experiment
          </button>
          <button onClick={() => setStage("Independent evidence")}>
            Try an independent case
          </button>
        </article>
      )}
      {stage === "Independent evidence" && (
        <article>
          <h3>M · Independent reconstruction</h3>
          <p>
            Calculate without copying the worked example. These numerical checks
            are limited formative evidence. Reading, animation and saved drafts
            earn no mastery or delayed-retention credit.
          </p>
          {!feedback && (
            <>
              <p>{task.prompt}</p>
              <label>
                Independent numerical answer
                <input
                  aria-label="Planning numerical answer"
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
                        lab,
                        seed,
                        at: Date.now(),
                        answer: value,
                        expected: task.expected,
                        passed,
                      },
                    ],
                  });
                  setFeedback(
                    `${passed ? "Case verified." : "Needs reconstruction."} Reference ${f(task.expected)}. ${task.reasoning}`,
                  );
                }}
              >
                Check planning response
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
                New planning case
              </button>
            </>
          )}
          <label>
            Prediction, observation and explanation
            <textarea
              aria-label="Planning explanation"
              rows={4}
              maxLength={16000}
              value={book.notes[lab] || ""}
              onChange={(e) =>
                setBook({
                  ...book,
                  notes: { ...book.notes, [lab]: e.target.value },
                })
              }
            />
          </label>
          <p>
            Record what you predicted, what you changed, what you observed and
            which signs, units or limiting case support your explanation. Saved,
            ungraded.
          </p>
          <label>
            Implementation and diagnosis draft
            <textarea
              aria-label="Planning implementation draft"
              rows={4}
              maxLength={16000}
              value={book.drafts[lab] || ""}
              onChange={(e) =>
                setBook({
                  ...book,
                  drafts: { ...book.drafts, [lab]: e.target.value },
                })
              }
            />
          </label>
          <p>
            No learner draft is executed here. Use the isolated Python workshop
            for its supported assignments.
          </p>
          <p>
            {book.attempts.filter((a) => a.lab === lab && a.passed).length}{" "}
            verified cases; {book.attempts.filter((a) => a.lab === lab).length}{" "}
            total attempts.
          </p>
          <button onClick={download}>Export planning evidence</button>
        </article>
      )}
      {storageError && <p role="alert">{storageError}</p>}
    </section>
  );
}
