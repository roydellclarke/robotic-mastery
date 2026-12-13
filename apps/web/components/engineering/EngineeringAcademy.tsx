"use client";
import dynamic from "next/dynamic";
import SceneTutor, { ExperimentGuide } from "../SceneTutor";
import { experimentGuidance } from "../../lib/experiment-guides";
import { useEffect, useState } from "react";
import CollapsibleControls from "../CollapsibleControls";
import LabBoundary from "../LabBoundary";
import MatrixDisplay from "../spatial/MatrixDisplay";
import JacobianCapstone from "./JacobianCapstone";
import EngineeringAssessment from "./EngineeringAssessment";
import DerivativePlot from "./DerivativePlot";
import {
  engineeringIds,
  mechanismIds,
  mechanisms,
  labMechanism,
  serialKinematics,
  finiteColumn,
  singularSystem,
  differentialIK,
  differentialMotion,
  ikTrace,
  forceMapping,
  singleDifferential,
  type Mechanism,
} from "../../lib/engineering";
import { engineeringLessons } from "../../lib/engineering-lessons";
import { sub3, norm3, type Vec3 } from "../../lib/spatial";
import type { SpatialView } from "../spatial/SpatialScene";
const Scene = dynamic(() => import("./MechanismScene"), {
  ssr: false,
  loading: () => <p>Loading the mechanism…</p>,
});
const f = (x: number) =>
  Number.isFinite(x) ? (Math.abs(x) < 1e-10 ? 0 : x).toFixed(5) : "∞";
const v = (a: number[]) => "[" + a.map(f).join(", ") + "]";
function NumberControl({
  label,
  value,
  onChange,
  min = -3.14,
  max = 3.14,
  step = 0.01,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label>
      {label}
      <input
        aria-label={label}
        type="number"
        min={min}
        max={max}
        step={step}
        value={+value.toFixed(6)}
        onChange={(e) => {
          if (e.target.value.trim() && Number.isFinite(e.target.valueAsNumber))
            onChange(Math.max(min, Math.min(max, e.target.valueAsNumber)));
        }}
      />
      <input
        aria-label={`${label} slider`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  );
}
export default function EngineeringAcademy() {
  const [element, setElement] = useState<[number, number]>([0, 0]);
  const [lab, setLab] = useState("revolute"),
    [stage, setStage] = useState("Why & analogy"),
    [spatial, setSpatial] = useState(true),
    [q, setQ] = useState([Math.PI / 4]),
    [qd, setQd] = useState([0.5]),
    [qdd, setQdd] = useState([0]),
    [selected, setSelected] = useState(0),
    [group, setGroup] = useState("Joint coordinates"),
    [h, setH] = useState(0.05),
    [frames, setFrames] = useState(true),
    [columns, setColumns] = useState(true),
    [expanded, setExpanded] = useState(true),
    [time, setTime] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1),
    [desired, setDesired] = useState<Vec3>([0.1, 0.1, 0]),
    [force, setForce] = useState<Vec3>([2, -3, 0]),
    [method, setMethod] = useState<"inverse" | "pseudoinverse" | "damped">(
      "damped",
    ),
    [damping, setDamping] = useState(0.1),
    [iteration, setIteration] = useState(0),
    [view, setView] = useState<SpatialView>({
      camera: "Isometric",
      projection: "perspective",
      axes: true,
      vectors: true,
      geometry: true,
      original: true,
    });
  const model: Mechanism =
      lab === "j9" ? (spatial ? "serial3" : "planar2") : labMechanism(lab),
    defs = mechanisms[model].joints,
    lesson = engineeringLessons[lab];
  function reset(id = lab, newModel = labMechanism(id)) {
    const home = [...mechanisms[newModel].home];
    setQ(home);
    setQd(home.map((_, i) => (i ? 0 : 0.5)));
    setQdd(home.map(() => 0));
    setTime(0);
    setPlaying(false);
    setIteration(0);
    setSelected(0);
    setElement([0, 0]);
    setGroup("Joint coordinates");
    setDesired(id === "j10" ? [0.8, 1, 0] : [0.1, 0.1, 0]);
  }
  function guidedExperiment() {
    reset(lab, model);
    const n = mechanisms[model].joints.length;
    setQdd(Array(n).fill(0));
    setGroup("Joint coordinates");
    if (["j1", "j2", "j3", "derivative", "chain"].includes(lab)) {
      setQ([Math.PI / 2]);
      setQd([lab === "j3" ? 0 : 0.5]);
    } else if (["j4", "second-order"].includes(lab)) {
      setQ([0]);
      setQd([0.5]);
    } else if (["j5", "j6", "j11", "partial", "j12"].includes(lab)) {
      setQ([0, Math.PI / 2]);
      setQd([0.5, -0.25]);
      setForce([2, -3, 0]);
    } else if (lab === "j7") {
      setQ([0, 0]);
      setQd([0, 0]);
      setDesired([1, 0, 0]);
      setMethod("pseudoinverse");
    } else if (["j8", "j9"].includes(lab)) {
      setQ(Array(n).fill(0));
      setQd(Array(n).fill(0));
    } else if (lab === "j10") setDesired([4, 0, 0]);
  }
  function choose(id: string) {
    setLab(id);
    setSpatial(true);
    reset(id);
    setStage("Why & analogy");
    history.replaceState(null, "", `/?view=engineering&lab=${id}`);
  }
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("lab");
    if (id && engineeringIds.includes(id)) {
      setLab(id);
      reset(id);
    }
  }, []);
  const safeQ = q.length === defs.length ? q : mechanisms[model].home,
    safeQd = qd.length === defs.length ? qd : safeQ.map(() => 0),
    safeQdd = qdd.length === defs.length ? qdd : safeQ.map(() => 0);
  const trace = lab === "j10" ? ikTrace(model, safeQ, desired, damping) : [],
    row = trace[Math.min(iteration, trace.length - 1)];
  const animated = safeQ.map(
      (x, i) => x + safeQd[i] * time + 0.5 * safeQdd[i] * time * time,
    ),
    differentialTrace =
      lab === "j7"
        ? differentialMotion(safeQ, desired, method, damping, time)
        : null,
    currentQ =
      lab === "j10" && row
        ? row.q
        : differentialTrace
          ? differentialTrace.q
          : animated,
    currentRates = safeQd.map((x, i) => x + safeQdd[i] * time),
    raw = serialKinematics(model, currentQ, currentRates, safeQdd),
    taskJ = model === "planar2" ? raw.jacobian.slice(0, 2) : raw.jacobian,
    solve = differentialIK(
      taskJ,
      desired.slice(0, taskJ.length),
      method,
      damping,
    ),
    effectiveRates =
      lab === "j7" ? solve.rates || safeQ.map(() => 0) : currentRates,
    m = serialKinematics(model, currentQ, effectiveRates, safeQdd),
    fd = finiteColumn(model, currentQ, Math.min(selected, defs.length - 1), h),
    sv = singularSystem(taskJ),
    power = forceMapping(model, currentQ, effectiveRates, force),
    single = singleDifferential(
      2,
      currentQ[0],
      effectiveRates[0],
      safeQdd[0],
      h,
    );
  useEffect(() => {
    if (!playing) return;
    let previous = performance.now();
    const timer = setInterval(
      () => {
        const now = performance.now(),
          dt = ((now - previous) / 1000) * speed;
        previous = now;
        if (lab === "j10")
          setIteration((i) => {
            if (i >= trace.length - 1) {
              setPlaying(false);
              return i;
            }
            return i + 1;
          });
        else
          setTime((t) => {
            if (t + dt >= 4) {
              setPlaying(false);
              return 4;
            }
            return t + dt;
          });
      },
      lab === "j10" ? 500 : 40,
    );
    return () => clearInterval(timer);
  }, [playing, speed, lab, trace.length]);
  function changeArray(kind: "q" | "qd" | "qdd", i: number, value: number) {
    setPlaying(false);
    setTime(0);
    setIteration(0);
    const setter = kind === "q" ? setQ : kind === "qd" ? setQd : setQdd;
    setter((a) =>
      safeQ.map((x, k) => (k === i ? value : (a[k] ?? (kind === "q" ? x : 0)))),
    );
  }
  function posture(values: number[]) {
    setQ(values);
    setTime(0);
    setPlaying(false);
    setIteration(0);
  }
  return (
    <section
      className="engineering-academy"
      aria-label="Joint calculus and Jacobian laboratories"
    >
      <h2>Mechanisms, calculus and Jacobian mastery</h2>
      <p>
        Follow the physical cause through geometry, sensitivity, motion and
        independent evidence. Each experiment uses its own declared mechanism
        and equations.
      </p>
      <label>
        Laboratory
        <select
          aria-label="Engineering laboratory"
          value={lab}
          onChange={(e) => choose(e.target.value)}
        >
          <optgroup label="Joint anatomy">
            {mechanismIds.map((id) => (
              <option key={id} value={id}>
                {engineeringLessons[id].title}
              </option>
            ))}
          </optgroup>
          <optgroup label="Calculus bridge">
            {["derivative", "partial", "chain", "second-order"].map((id) => (
              <option key={id} value={id}>
                {engineeringLessons[id].title}
              </option>
            ))}
          </optgroup>
          <optgroup label="Jacobian J1–J12">
            {Array.from({ length: 12 }, (_, i) => `j${i + 1}`).map((id) => (
              <option key={id} value={id}>
                {engineeringLessons[id].title}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <h3>{lesson.title}</h3>
      <p>
        <a href={`/?lesson=${lesson.course}`}>Connected course lesson</a> ·{" "}
        <a href="/?view=spatial">Spatial prerequisites</a>
      </p>
      <nav className="spatial-tabs" aria-label="Engineering learning stages">
        {[
          "Why & analogy",
          "Experiment",
          "Worked derivation",
          "Mastery evidence",
        ].map((s) => (
          <button
            key={s}
            className={s === stage ? "active" : ""}
            onClick={() => {
              setPlaying(false);
              setStage(s);
            }}
          >
            {s}
          </button>
        ))}
      </nav>
      {stage === "Why & analogy" && (
        <article>
          <h3>W · Why this matters</h3>
          <p>{lesson.why}</p>
          <p>
            Prerequisites: coordinates, rigid rotations and carried frames. Next
            use: predict motion, validate derivatives and choose feasible joint
            commands.
          </p>
          <h3>A · Familiar model</h3>
          <p>{lesson.analogy}</p>
          <p>
            <strong>Analogy boundary:</strong> {lesson.limit}
          </p>
          <button onClick={() => setStage("Experiment")}>
            Explore the causal model
          </button>
        </article>
      )}
      {stage === "Experiment" && (
        <>
          <ExperimentGuide
            guidance={experimentGuidance(lab, lesson)}
            onSetup={guidedExperiment}
          />
          <p>{lesson.notice}</p>
          <div className="engineering-grid">
            <div
              className={`engineering-interaction ${expanded ? "" : "controls-collapsed"}`}
            >
              <div
                className="engineering-viewport"
                data-testid="engineering-viewport"
              >
                <LabBoundary>
                  {lab === "derivative" ? (
                    <DerivativePlot q={currentQ[0]} h={h} />
                  ) : (
                    <Scene
                      model={model}
                      q={currentQ}
                      qd={effectiveRates}
                      qdd={safeQdd}
                      selected={Math.min(selected, defs.length - 1)}
                      selectedRow={lab === "j5" ? element[0] : undefined}
                      lab={lab}
                      h={h}
                      frames={frames}
                      columns={columns}
                      view={view}
                      desired={desired}
                      force={force}
                      showShape={["j8", "j9"].includes(lab)}
                    />
                  )}
                </LabBoundary>
                <div className="engineering-hud">
                  p (m) {v(m.tip)} · v (m/s) {v(m.velocity)}
                </div>
              </div>
              <CollapsibleControls
                expanded={expanded}
                onToggle={() => setExpanded(!expanded)}
                kind={lab === "derivative" ? "graph" : "3D"}
              >
                {lab === "j10" ? (
                  <>
                    <label>
                      Solver iteration
                      <input
                        aria-label="Solver iteration"
                        type="range"
                        min="0"
                        max={Math.max(0, trace.length - 1)}
                        value={Math.min(iteration, trace.length - 1)}
                        onChange={(e) => {
                          setPlaying(false);
                          setIteration(+e.target.value);
                        }}
                      />
                    </label>
                    <p>
                      Iteration {Math.min(iteration, trace.length - 1)} /{" "}
                      {trace.length - 1} · {row?.status}
                    </p>
                  </>
                ) : (
                  <label>
                    Control group
                    <select
                      aria-label="Engineering control group"
                      value={group}
                      onChange={(e) => setGroup(e.target.value)}
                    >
                      {[
                        "Joint coordinates",
                        "Joint velocities",
                        "Joint accelerations",
                        "Perturbation",
                        "Desired vector",
                        "Camera & overlays",
                      ]
                        .filter(
                          (g) =>
                            lab !== "j7" ||
                            ![
                              "Joint velocities",
                              "Joint accelerations",
                              "Perturbation",
                            ].includes(g),
                        )
                        .map((g) => (
                          <option key={g}>{g}</option>
                        ))}
                    </select>
                  </label>
                )}
                {lab !== "j10" &&
                  [
                    "Joint coordinates",
                    "Joint velocities",
                    "Joint accelerations",
                  ].includes(group) && (
                    <div className="engineering-inputs">
                      {defs.map((j, i) => {
                        const kind =
                            group === "Joint coordinates"
                              ? "q"
                              : group === "Joint velocities"
                                ? "qd"
                                : "qdd",
                          angle = kind === "q" && j.kind === "R",
                          arr =
                            kind === "q"
                              ? safeQ
                              : kind === "qd"
                                ? safeQd
                                : safeQdd;
                        return (
                          <NumberControl
                            key={`${i}-${kind}`}
                            label={`Joint ${i + 1} ${kind} (${angle ? "°" : j.kind === "R" ? (kind === "qd" ? "rad/s" : "rad/s²") : kind === "q" ? "m" : kind === "qd" ? "m/s" : "m/s²"})`}
                            value={angle ? (arr[i] * 180) / Math.PI : arr[i]}
                            min={
                              angle
                                ? -180
                                : kind === "q" && j.kind === "P"
                                  ? 0
                                  : -3
                            }
                            max={angle ? 180 : 3}
                            step={angle ? 1 : 0.01}
                            onChange={(x) =>
                              changeArray(
                                kind,
                                i,
                                angle ? (x * Math.PI) / 180 : x,
                              )
                            }
                          />
                        );
                      })}
                    </div>
                  )}
                {group === "Perturbation" && (
                  <NumberControl
                    label="Increment h (rad or m)"
                    value={h}
                    min={0.0000001}
                    max={0.5}
                    step={0.000001}
                    onChange={setH}
                  />
                )}
                {(group === "Desired vector" || lab === "j10") && (
                  <div className="engineering-inputs">
                    {[0, 1, 2]
                      .slice(0, model === "planar2" ? 2 : 3)
                      .map((i) => (
                        <NumberControl
                          key={i}
                          label={`${lab === "j11" ? "Force" : lab === "j10" ? "Target position" : "Desired velocity"} ${["X", "Y", "Z"][i]} (${lab === "j11" ? "N" : lab === "j10" ? "m" : "m/s"})`}
                          value={(lab === "j11" ? force : desired)[i]}
                          min={-5}
                          max={5}
                          onChange={(x) => {
                            const copy = [
                              ...(lab === "j11" ? force : desired),
                            ] as Vec3;
                            copy[i] = x;
                            if (lab === "j11") setForce(copy);
                            else {
                              setDesired(copy);
                              setIteration(0);
                            }
                          }}
                        />
                      ))}
                  </div>
                )}
                {group === "Camera & overlays" && (
                  <>
                    <label>
                      Camera
                      <select
                        aria-label="Engineering camera"
                        value={view.camera}
                        onChange={(e) =>
                          setView({
                            ...view,
                            camera: e.target.value as SpatialView["camera"],
                          })
                        }
                      >
                        {["Isometric", "Front", "Top", "Side"].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Projection
                      <select
                        aria-label="Engineering projection"
                        value={view.projection}
                        onChange={(e) =>
                          setView({
                            ...view,
                            projection: e.target
                              .value as SpatialView["projection"],
                          })
                        }
                      >
                        <option>perspective</option>
                        <option>orthographic</option>
                      </select>
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={frames}
                        onChange={(e) => setFrames(e.target.checked)}
                      />
                      Moving link frames
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={columns}
                        onChange={(e) => setColumns(e.target.checked)}
                      />
                      Selected sensitivity column
                    </label>
                  </>
                )}
                <div className="engineering-actions">
                  <button onClick={() => setPlaying(!playing)}>
                    {playing ? "Pause" : "Play"}
                  </button>
                  <button
                    onClick={() => {
                      setPlaying(false);
                      if (lab === "j10")
                        setIteration((i) => Math.max(0, i - 1));
                      else setTime((t) => Math.max(0, t - 0.05));
                    }}
                  >
                    − Step
                  </button>
                  <button
                    onClick={() => {
                      setPlaying(false);
                      if (lab === "j10")
                        setIteration((i) => Math.min(trace.length - 1, i + 1));
                      else setTime((t) => Math.min(4, t + 0.05));
                    }}
                  >
                    + Step
                  </button>
                  <button onClick={() => reset(lab, model)}>
                    Reset experiment
                  </button>
                </div>
                {lab !== "j10" && (
                  <label>
                    Time (s)
                    <input
                      aria-label="Engineering time"
                      type="range"
                      min="0"
                      max="4"
                      step=".01"
                      value={time}
                      onChange={(e) => {
                        setPlaying(false);
                        setTime(+e.target.value);
                      }}
                    />
                  </label>
                )}
                <label>
                  Playback speed
                  <select
                    aria-label="Engineering playback speed"
                    value={speed}
                    onChange={(e) => setSpeed(+e.target.value)}
                  >
                    {[0.25, 0.5, 1, 2].map((x) => (
                      <option key={x} value={x}>
                        {x}×
                      </option>
                    ))}
                  </select>
                </label>
              </CollapsibleControls>
            </div>
            <article className="engineering-results">
              <h3>Inspect the actual state</h3>
              <dl>
                <dt>Tool position (m)</dt>
                <dd data-testid="engineering-position">{v(m.tip)}</dd>
                <dt>Tool velocity (m/s)</dt>
                <dd data-testid="engineering-velocity">{v(m.velocity)}</dd>
                {lab !== "j7" && (
                  <>
                    <dt>Tool acceleration (m/s²)</dt>
                    <dd data-testid="engineering-acceleration">
                      {v(m.acceleration)}
                    </dd>
                  </>
                )}
              </dl>
              <label>
                Selected joint / sensitivity column
                <select
                  aria-label="Selected engineering joint"
                  value={Math.min(selected, defs.length - 1)}
                  onChange={(e) => setSelected(+e.target.value)}
                >
                  {defs.map((j, i) => (
                    <option key={i} value={i}>
                      Joint {i + 1} ·{" "}
                      {j.kind === "R" ? "revolute" : "prismatic"}
                    </option>
                  ))}
                </select>
              </label>
              <MatrixDisplay
                matrix={m.jacobian}
                label="Position Jacobian · rows X/Y/Z, columns joint inputs"
                selectedColumn={lab === "j5" ? undefined : selected}
                selectedCell={lab === "j5" ? element : undefined}
              />
              {lab === "six-axis" && (
                <MatrixDisplay
                  matrix={m.geometric}
                  label="Geometric Jacobian · position above angular velocity"
                  selectedColumn={selected}
                />
              )}
              <p>
                Fixed rigid-offset lengths (m):{" "}
                {v(m.joints.map((j) => j.length))}. Prismatic extension is
                listed as a joint coordinate, separately from these lengths.
              </p>
              {["derivative", "partial", "j2"].includes(lab) && (
                <>
                  <p>
                    Finite quotient Δp/h:{" "}
                    <output data-testid="engineering-finite">
                      {v(fd.estimate)}
                    </output>
                  </p>
                  <p>
                    Analytical column: {v(fd.analytic)} · norm error{" "}
                    {fd.error.toExponential(4)}.
                  </p>
                  {lab === "derivative" && (
                    <p>
                      Graph secant dx/dq={f(single.secant)} m/rad; tangent=
                      {f(single.tangent)} m/rad.
                    </p>
                  )}
                  <p>
                    h is a joint-coordinate increment, not seconds. Very small h
                    can amplify subtraction roundoff.
                  </p>
                </>
              )}
              {["j4", "second-order"].includes(lab) && (
                <>
                  <p data-testid="engineering-driven">
                    J q̈ = {v(m.accelerationDriven)} m/s².
                  </p>
                  <p data-testid="engineering-convective">
                    J̇ q̇ = {v(m.accelerationConvective)} m/s².
                  </p>
                  <p>
                    For the single-link X output, ∂²x/∂q²={f(single.hx)} m/rad².
                    It is not itself acceleration.
                  </p>
                </>
              )}
              {["j1", "j3", "chain"].includes(lab) && (
                <p>
                  Selected J remains {v(m.columns[selected])} per
                  joint-coordinate unit even at zero rate. v=Σ columnᵢ q̇ᵢ=
                  {v(m.velocity)} m/s.
                </p>
              )}
              {lab === "j5" && (
                <>
                  <label>
                    Jacobian element
                    <select
                      aria-label="Jacobian element"
                      value={element.join(",")}
                      onChange={(e) => {
                        const cell = e.target.value.split(",").map(Number) as [
                          number,
                          number,
                        ];
                        setElement(cell);
                        setSelected(cell[1]);
                      }}
                    >
                      {[0, 1].flatMap((r) =>
                        [0, 1].map((c) => (
                          <option key={`${r},${c}`} value={`${r},${c}`}>
                            J{r + 1}
                            {c + 1}: ∂{r === 0 ? "X" : "Y"}/∂q{c + 1}
                          </option>
                        )),
                      )}
                    </select>
                  </label>
                  <p data-testid="jacobian-element-meaning">
                    J{element[0] + 1}
                    {element[1] + 1} = {f(m.jacobian[element[0]][element[1]])}{" "}
                    m/rad. Holding the other joint fixed, a +0.01 rad change in
                    joint {element[1] + 1} predicts approximately{" "}
                    {f(0.01 * m.jacobian[element[0]][element[1]])} m change in
                    world {element[0] === 0 ? "X" : "Y"}. The component arrow
                    isolates this signed output.
                  </p>
                  <p>
                    J₁₁ and J₂₁ describe shoulder effects on X and Y; J₁₂ and
                    J₂₂ describe elbow effects. Select each column and compare
                    its arrow.
                  </p>
                </>
              )}
              {lab === "j6" && (
                <>
                  <div className="engineering-actions">
                    {[0, 1, 2].map((i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setQd(
                            i === 0 ? [1, 0] : i === 1 ? [0, 1] : [0.5, -0.25],
                          );
                          setTime(0);
                          setPlaying(false);
                        }}
                      >
                        {i === 0
                          ? "Shoulder only"
                          : i === 1
                            ? "Elbow only"
                            : "Both joints"}
                      </button>
                    ))}
                  </div>
                  <p>
                    Weighted contributions:{" "}
                    {m.columns
                      .map(
                        (c, i) =>
                          `${v(c.map((x) => x * effectiveRates[i]))} m/s`,
                      )
                      .join(" + ")}
                    . Arrows join head to tail.
                  </p>
                </>
              )}
              {["j7", "j8", "j9", "j10"].includes(lab) && (
                <>
                  <p data-testid="engineering-rank">
                    Task rank {sv.rank} / {taskJ.length} · singular values{" "}
                    {v(sv.values)} · condition {f(sv.condition)}.
                  </p>
                  {model === "planar2" && (
                    <p>
                      det J ={" "}
                      {f(taskJ[0][0] * taskJ[1][1] - taskJ[0][1] * taskJ[1][0])}{" "}
                      m²/rad².
                    </p>
                  )}
                  <p>
                    Numerical rank tolerance {sv.tolerance.toExponential(2)}.
                    Principal direction vectors:{" "}
                    {sv.directions.map((u) => v(u)).join("; ")}.
                  </p>
                </>
              )}
              {lab === "j7" && (
                <>
                  <label>
                    Inverse method
                    <select
                      aria-label="Differential IK method"
                      value={method}
                      onChange={(e) =>
                        setMethod(e.target.value as typeof method)
                      }
                    >
                      <option>inverse</option>
                      <option>pseudoinverse</option>
                      <option>damped</option>
                    </select>
                  </label>
                  <NumberControl
                    label="Damping λ"
                    value={damping}
                    min={0}
                    max={1}
                    onChange={setDamping}
                  />
                  <p>{solve.error}</p>
                  <p data-testid="engineering-solved-rates">
                    Solved joint rates (rad/s):{" "}
                    {solve.rates ? v(solve.rates) : "unavailable"}
                  </p>
                  <p>Achieved velocity {v(solve.achieved)} m/s.</p>
                  <p data-testid="engineering-residual">
                    Residual desired − achieved {v(solve.residual)} m/s · norm{" "}
                    {f(Math.hypot(...solve.residual))}.
                  </p>
                </>
              )}
              {["j8", "j9"].includes(lab) && (
                <>
                  <button onClick={() => posture(safeQ.map(() => 0))}>
                    Straight configuration
                  </button>
                  <button onClick={() => posture(mechanisms[model].home)}>
                    Bent configuration
                  </button>
                  <p>
                    The velocity shape maps the unit Euclidean revolute-rate
                    ball ‖q̇‖₂≤1 rad/s. World glyph scale: 0.4 seconds. A
                    collapsed semiaxis is an unavailable instantaneous
                    direction, not a workspace boundary.
                  </p>
                </>
              )}
              {lab === "j9" && (
                <label>
                  Manipulability task
                  <select
                    aria-label="Manipulability task"
                    value={spatial ? "spatial" : "planar"}
                    onChange={(e) => {
                      const next = e.target.value === "spatial";
                      setSpatial(next);
                      reset(lab, next ? "serial3" : "planar2");
                    }}
                  >
                    <option value="spatial">Spatial ellipsoid · 3R</option>
                    <option value="planar">Planar ellipse · 2R</option>
                  </select>
                </label>
              )}
              {lab === "j10" && row && (
                <>
                  <NumberControl
                    label="IK damping λ"
                    value={damping}
                    min={0}
                    max={1}
                    onChange={(x) => {
                      setDamping(x);
                      setIteration(0);
                    }}
                  />
                  <p data-testid="engineering-ik-status">
                    {trace.at(-1)!.status}; final error {f(trace.at(-1)!.error)}{" "}
                    m.
                  </p>
                  <p>
                    Current error {f(row.error)} m; proposed Δq {v(row.delta)}{" "}
                    rad; accepted step fraction {row.step}.
                  </p>
                  <details>
                    <summary>Full solver trace</summary>
                    <table>
                      <thead>
                        <tr>
                          <th>Iteration</th>
                          <th>Error (m)</th>
                          <th>Step</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {trace.map((r, i) => (
                          <tr key={i}>
                            <td>{i}</td>
                            <td>{f(r.error)}</td>
                            <td>{r.step}</td>
                            <td>{r.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                </>
              )}
              {lab === "j11" && (
                <>
                  <p data-testid="engineering-torques">
                    Joint torque JᵀF (N·m): {v(power.torques)}
                  </p>
                  <p data-testid="engineering-power">
                    F·v={f(power.cartesianPower)} W; τ·q̇={f(power.jointPower)}{" "}
                    W.
                  </p>
                  <p>
                    These are generalized loads for the stated applied-force
                    sign. Opposing actuator effort, gravity, inertia and
                    friction require additional terms.
                  </p>
                </>
              )}
              <p>
                Animation time {f(time)} s.{" "}
                {lab === "j7"
                  ? `The 2R differential command is recomputed during integration; advanced ${f(differentialTrace?.elapsed || 0)} s. ${differentialTrace?.warning || ""}`
                  : "q(t)=q₀+q̇₀t+½q̈t², q̇(t)=q̇₀+q̈t."}{" "}
                Fixed offsets never change. This is an ideal kinematic model
                with no collision or actuator-limit validation.
              </p>
            </article>
          </div>
          <article>
            <h3>Read the arrows and symbols</h3>
            <p>
              Purple: selected position sensitivity, drawn at 0.35 display
              scale. Orange: velocity drawn with a 0.5 s scale. Magenta:
              acceleration drawn with a 0.5 s² scale. Teal: rigid links. Yellow:
              selected joint. X/Y/Z frame axes are red/green/blue. Arrow scales
              are explicit so quantities with different units are not compared
              as identical lengths.
            </p>
            <p>{lesson.insight}</p>
          </article>
        </>
      )}
      {stage === "Experiment" && (
        <SceneTutor
          context={{
            version: 1,
            labId: lab,
            concept: lesson.title,
            parameters: {
              mechanism: model,
              q: currentQ,
              qd: effectiveRates,
              qdd: safeQdd,
              selectedJoint: selected,
              increment: h,
              desired,
              force,
              damping,
              method,
            },
            results: {
              position: m.tip,
              velocity: m.velocity,
              acceleration: lab === "j7" ? null : m.acceleration,
              jacobian: m.jacobian,
              singularValues: sv.values,
              rank: sv.rank,
              condition: Number.isFinite(sv.condition) ? sv.condition : null,
              ikResidual: solve.residual,
              forceTorques: power.torques,
            },
            view: { ...view, frames, columns, time },
            guidance: experimentGuidance(lab, lesson),
            action: {
              id: "guided-experiment",
              label: "Load the concept demonstration",
            },
          }}
          onSetup={guidedExperiment}
        />
      )}
      {stage === "Worked derivation" && (
        <article>
          <h3>E · Reconstruct a concrete case</h3>
          <ol>
            {lesson.example.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          <h3>P · In plain language</h3>
          <p>{lesson.plain}</p>
          <h3>T · Derive the relationship</h3>
          <ol>
            {lesson.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          {lesson.technical.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
          <h3>I · Fundamental insight</h3>
          <p>{lesson.insight}</p>
          <h4>Diagnose a tempting mistake</h4>
          <p>{lesson.mistake}</p>
          <p>{lesson.repair}</p>
          <button onClick={() => setStage("Experiment")}>
            Test the limiting cases
          </button>
        </article>
      )}
      {stage === "Mastery evidence" && (
        <>
          {lab === "j12" && <JacobianCapstone />}
          <EngineeringAssessment
            lab={lab}
            onExperiment={() => setStage("Experiment")}
          />
        </>
      )}
    </section>
  );
}
