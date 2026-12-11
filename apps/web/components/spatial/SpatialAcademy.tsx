"use client";
import dynamic from "next/dynamic";
import SceneTutor, { ExperimentGuide } from "../SceneTutor";
import { experimentGuidance } from "../../lib/experiment-guides";
import { useEffect, useState } from "react";
import {
  evaluateSpatial,
  animatedSpatial,
  spatialInitial,
  spatialIds,
  spatialStorageKey,
  loadSpatialNotebook,
  emptySpatialNotebook,
  norm3,
  type SpatialLab,
  type SpatialState,
  type SpatialNotebook,
  type Vec3,
} from "../../lib/spatial";
import { spatialLessons } from "../../lib/spatial-lessons";
import { useLabTimeline } from "./useLabTimeline";
import type { SpatialView } from "./SpatialScene";
import SpatialParameter from "./SpatialParameter";
import CollapsibleControls from "../CollapsibleControls";
import LabBoundary from "../LabBoundary";
const Scene = dynamic(() => import("./SpatialScene"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading">Loading spatial experiment…</div>
  ),
});
type Stage =
  "Why & analogy" | "Experiment" | "Worked derivation" | "Mastery evidence";
type Preset = "reset" | "yaw90" | "origin-on-point" | "reflect" | "world-pivot";
const labels = ["X", "Y", "Z"];
export default function SpatialAcademy() {
  const [lab, setLab] = useState<SpatialLab>("coordinates"),
    [base, setBase] = useState<SpatialState>(spatialInitial),
    [stage, setStage] = useState<Stage>("Why & analogy"),
    [group, setGroup] = useState<"position" | "orientation">("position");
  const [view, setView] = useState<SpatialView>({
      camera: "Isometric",
      projection: "perspective",
      axes: true,
      vectors: true,
      geometry: true,
      original: true,
    }),
    [precision, setPrecision] = useState(3),
    [showMath, setShowMath] = useState(true),
    [controlsExpanded, setControlsExpanded] = useState(true);
  const timeline = useLabTimeline(),
    state = animatedSpatial(base, timeline.time),
    model = evaluateSpatial(lab, state),
    lesson = spatialLessons[lab];
  const [book, setBook] = useState<SpatialNotebook>(emptySpatialNotebook),
    [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState(""),
    [prediction, setPrediction] = useState(""),
    [feedback, setFeedback] = useState(""),
    [diagnosis, setDiagnosis] = useState(""),
    [transfer, setTransfer] = useState(""),
    [seed, setSeed] = useState(1),
    [submitted, setSubmitted] = useState(false);
  useEffect(() => {
    try {
      setBook(loadSpatialNotebook(localStorage.getItem(spatialStorageKey)));
    } catch {}
    const query = new URLSearchParams(location.search).get("lab");
    if (spatialIds.includes(query as SpatialLab)) setLab(query as SpatialLab);
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(spatialStorageKey, JSON.stringify(book));
        setStorageError("");
      } catch {
        setStorageError(
          "Browser storage unavailable. Export your evidence before leaving.",
        );
      }
  }, [book, ready]);
  function select(next: SpatialLab) {
    setLab(next);
    setBase(spatialInitial());
    timeline.reset();
    setPrediction("");
    setFeedback("");
    setDiagnosis("");
    setTransfer("");
    setSubmitted(false);
    setStage("Why & analogy");
  }
  function preset(action: Preset) {
    timeline.reset();
    const initial = spatialInitial();
    switch (action) {
      case "reset":
        setBase(initial);
        break;
      case "yaw90":
        setBase({ ...initial, yaw: Math.PI / 2 });
        break;
      case "origin-on-point":
        setBase({
          ...initial,
          translation: [...initial.point] as Vec3,
          yaw: Math.PI / 2,
        });
        break;
      case "reflect":
        setBase({ ...initial, reflect: true });
        break;
      case "world-pivot":
        setBase({ ...initial, yaw: Math.PI / 2, pivot: "world" });
        break;
    }
  }
  function angle(key: "roll" | "pitch" | "yaw", degrees: number) {
    timeline.setPlaying(false);
    setBase({
      ...base,
      [key]:
        (degrees * Math.PI) / 180 -
        (key === "yaw" ? (timeline.time * Math.PI) / 2 : 0),
    });
  }
  function translate(i: number, value: number) {
    timeline.setPlaying(false);
    setBase({
      ...base,
      translation: base.translation.map((x, k) =>
        k === i ? value : x,
      ) as Vec3,
    });
  }
  function attempt(
    kind: "prediction" | "transfer" | "diagnosis",
    passed: boolean,
    note: string,
    snapshot = state,
  ) {
    setBook((b) => ({
      ...b,
      attempts: [
        ...b.attempts,
        {
          lab,
          kind,
          passed,
          note,
          at: Date.now(),
          snapshot: structuredClone(snapshot),
        },
      ],
    }));
  }
  const f = (n: number) =>
      Number(Math.abs(n) < 1e-10 ? 0 : n).toFixed(precision),
    vector = (v: Vec3) => `[${v.map(f).join(", ")}]`;
  const question =
    lab === "coordinates"
      ? "With point [2,1,0.5] m, origin [1,0,0] m and +90° yaw, predict local Y (m)."
      : lab === "handedness"
        ? "Predict the determinant after reflecting only the X basis axis."
        : lab === "pose"
          ? "Starting centre [3,1,0.5] m: predict centre X after +90° yaw about the world origin (m)."
          : "Predict the norm of local point coordinates when the local origin is moved exactly onto the fixed point (m).";
  function runPrediction() {
    let s = spatialInitial();
    if (lab === "coordinates") s.yaw = Math.PI / 2;
    else if (lab === "handedness") s.reflect = true;
    else if (lab === "pose") {
      s.yaw = Math.PI / 2;
      s.pivot = "world";
    } else s.translation = [...s.point];
    const m = evaluateSpatial(lab, s),
      actual =
        lab === "coordinates"
          ? m.local[1]
          : lab === "handedness"
            ? m.determinant
            : lab === "pose"
              ? m.centre[0]
              : norm3(m.local);
    const pass =
      prediction.trim() !== "" &&
      Number.isFinite(Number(prediction)) &&
      Math.abs(Number(prediction) - actual) < 0.005;
    preset(
      lab === "coordinates"
        ? "yaw90"
        : lab === "handedness"
          ? "reflect"
          : lab === "pose"
            ? "world-pivot"
            : "origin-on-point",
    );
    attempt(
      "prediction",
      pass,
      pass
        ? "Prediction matched the observed experiment"
        : lesson.misconception,
      s,
    );
    setFeedback(
      `${pass ? "Prediction verified." : "Compare your prediction with the observed result."} Actual: ${f(actual)}${lab === "handedness" ? " (dimensionless)" : " m"}. ${lesson.repair}`,
    );
  }
  const trial = 2 + (seed % 7) * 0.2,
    trialY = 0.6 + (seed % 5) * 0.3,
    reflected = seed % 2 === 1;
  const transferQuestion =
    lab === "handedness"
      ? `A unit orthogonal basis is turned 60° about Z${reflected ? " and then one axis is reflected" : ""}. What is its determinant?`
      : lab === "pose"
        ? `An unfamiliar body starts with centre [${trial.toFixed(1)},${trialY.toFixed(1)},0.4] m. It rotates +90° about the world origin. What is its new X coordinate (m)?`
        : `An unfamiliar fixed point is [${trial.toFixed(1)},${trialY.toFixed(1)},0.4] m. A local frame has origin [0.5,0,0] m and +90° yaw. What is local Y (m)?`;
  const trialState: SpatialState = {
    ...spatialInitial(),
    point: [trial, trialY, 0.4],
    translation:
      lab === "pose" || lab === "handedness" ? [0, 0, 0] : [0.5, 0, 0],
    yaw: lab === "handedness" ? Math.PI / 3 : Math.PI / 2,
    pivot: lab === "pose" ? "world" : "centre",
    reflect: lab === "handedness" && reflected,
  };
  const trialModel = evaluateSpatial(lab, trialState);
  const transferAnswer =
    lab === "handedness"
      ? trialModel.determinant
      : lab === "pose"
        ? trialModel.centre[0]
        : trialModel.local[1];
  function checkTransfer() {
    const pass =
      transfer.trim() !== "" &&
      Number.isFinite(Number(transfer)) &&
      Math.abs(Number(transfer) - transferAnswer) < 0.005;
    attempt(
      "transfer",
      pass,
      `${transferQuestion} Submitted ${transfer}. ${pass ? "Numerical transfer verified" : lesson.misconception}`,
      trialState,
    );
    setSubmitted(true);
    setFeedback(
      `${pass ? "Numerical transfer verified." : "Revisit the frame and pivot before trying another case."} Reference result: ${f(transferAnswer)}. Explain the sign and reconstruct the result independently.`,
    );
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(book, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "spatial-learning-evidence.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const attempts = book.attempts.filter((a) => a.lab === lab),
    proved = (kind: string) =>
      attempts.some((a) => a.kind === kind && a.passed);
  return (
    <section className="spatial-academy">
      <header>
        <span className="eyebrow">EXISTING ACADEMY · SPATIAL FOUNDATIONS</span>
        <h1>Make spatial mathematics visible</h1>
        <p>
          Explore coordinates, handedness and pose through four dedicated 3D
          experiments. Predict first, change one variable, then explain what
          stayed fixed.
        </p>
        <button onClick={download}>Export spatial evidence</button>
      </header>
      <nav
        aria-label="Spatial laboratory collection"
        className="spatial-selector"
      >
        {spatialIds.map((id) => (
          <button
            key={id}
            className={lab === id ? "active" : ""}
            onClick={() => select(id)}
          >
            {spatialLessons[id].number}. {spatialLessons[id].title}
          </button>
        ))}
      </nav>
      <h2>{lesson.title}</h2>
      <p>
        <a href={`/?lesson=${lesson.course}`}>Related course lesson</a> ·{" "}
        <a href="/?view=mastery">Continue toward kinematics</a>
      </p>
      <nav aria-label="Spatial learning stages" className="spatial-tabs">
        {(
          [
            "Why & analogy",
            "Experiment",
            "Worked derivation",
            "Mastery evidence",
          ] as Stage[]
        ).map((name) => (
          <button
            key={name}
            className={stage === name ? "active" : ""}
            onClick={() => {
              setStage(name);
              setFeedback("");
              timeline.setPlaying(false);
            }}
          >
            {name}
          </button>
        ))}
      </nav>
      {storageError && <p role="alert">{storageError}</p>}
      {stage === "Why & analogy" && (
        <article>
          <span className="adept-letter">W · Why should I care?</span>
          <h3>The engineering problem</h3>
          <p>{lesson.why.problem}</p>
          <p>{lesson.why.role}</p>
          <dl className="spatial-relevance">
            <dt>Builds on</dt>
            <dd>{lesson.why.prior}</dd>
            <dt>Unlocks</dt>
            <dd>{lesson.why.next}</dd>
            <dt>Cost of misunderstanding</dt>
            <dd>{lesson.why.risk}</dd>
          </dl>
          <span className="adept-letter">A · Analogy</span>
          <h3>Make the connection</h3>
          <p>{lesson.analogy}</p>
          <p className="adept-boundary">
            <strong>Where the analogy stops:</strong> {lesson.limit}
          </p>
          <button onClick={() => setStage("Experiment")}>
            Show me: open the experiment
          </button>
        </article>
      )}
      {stage === "Experiment" && (
        <>
          <ExperimentGuide
            guidance={experimentGuidance(lab)}
            onSetup={() => {
              setBase({
                ...spatialInitial(),
                yaw: Math.PI / 2,
                pivot: lab === "pose" ? "world" : "centre",
              });
              timeline.reset();
            }}
          />
          <div className="spatial-intent">
            <span className="adept-letter">D · Diagram and intervention</span>
            <p>
              {lab === "pose"
                ? "Change orientation with the centre pivot, then compare the world-origin pivot. Watch whether the body centre actually moves."
                : lab === "handedness"
                  ? "Reverse cross-product order, then reflect one basis axis. Compare the normal, column lengths and determinant."
                  : "The yellow point is stationary in the world. Change only the measuring frame and watch the local coordinates respond."}
            </p>
          </div>
          <div className="spatial-experiment-grid">
            <article className="spatial-live-panel">
              <div
                className="spatial-interaction"
                data-testid="spatial-interaction"
                data-controls-collapsed={!controlsExpanded}
              >
                <div
                  className="spatial-canvas"
                  role="img"
                  aria-label={`${lesson.title}: live 3D experiment`}
                >
                  <LabBoundary>
                    <Scene lab={lab} state={state} view={view} />
                  </LabBoundary>
                  <div className="spatial-hud" data-testid="spatial-hud">
                    <span>
                      {lab === "pose"
                        ? "Actual centre (m)"
                        : lab === "handedness"
                          ? `${base.reverse ? "Y × X" : "X × Y"} · determinant ${f(model.determinant)}`
                          : "Local point coordinates (m)"}
                    </span>
                    <strong>
                      {vector(
                        lab === "pose"
                          ? model.centre
                          : lab === "handedness"
                            ? model.product
                            : model.local,
                      )}
                    </strong>
                  </div>
                </div>
                <div
                  className="spatial-controls"
                  data-testid="spatial-controls"
                >
                  <CollapsibleControls
                    expanded={controlsExpanded}
                    onToggle={() => setControlsExpanded((open) => !open)}
                  >
                    <div className="spatial-control-tabs">
                      <button
                        className={group === "position" ? "active" : ""}
                        onClick={() => setGroup("position")}
                      >
                        Position controls
                      </button>
                      <button
                        className={group === "orientation" ? "active" : ""}
                        onClick={() => setGroup("orientation")}
                      >
                        Orientation controls
                      </button>
                    </div>
                    {lab === "handedness" ? (
                      <div className="spatial-control-grid">
                        <label>
                          <input
                            type="checkbox"
                            aria-label="Reflect X basis axis"
                            checked={base.reflect}
                            onChange={(e) => {
                              timeline.setPlaying(false);
                              setBase({ ...base, reflect: e.target.checked });
                            }}
                          />
                          Reflect X axis
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            aria-label="Reverse cross-product order"
                            checked={base.reverse}
                            onChange={(e) =>
                              setBase({ ...base, reverse: e.target.checked })
                            }
                          />
                          Use Y × X
                        </label>
                        <SpatialParameter
                          label="Yaw (°)"
                          inputLabel="Basis yaw exact"
                          sliderLabel="Basis yaw"
                          value={(state.yaw * 180) / Math.PI}
                          min={-180}
                          max={180}
                          step={1}
                          onChange={(v) => angle("yaw", v)}
                        />
                      </div>
                    ) : group === "position" ? (
                      <div className="spatial-control-grid">
                        {base.translation.map((x, i) => (
                          <SpatialParameter
                            key={i}
                            label={`${lab === "pose" ? "Initial offset" : "Frame origin"} ${labels[i]} (m)`}
                            inputLabel={`Spatial ${labels[i]} exact`}
                            sliderLabel={`Spatial ${labels[i]} position`}
                            value={x}
                            min={-3}
                            max={3}
                            step={0.01}
                            onChange={(v) => translate(i, v)}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="spatial-control-grid">
                        {(["roll", "pitch", "yaw"] as const).map((key) => (
                          <SpatialParameter
                            key={key}
                            label={`${key} (°)`}
                            inputLabel={`Spatial ${key} exact`}
                            sliderLabel={`Spatial ${key} angle`}
                            value={(state[key] * 180) / Math.PI}
                            min={-180}
                            max={180}
                            step={1}
                            onChange={(v) => angle(key, v)}
                          />
                        ))}
                      </div>
                    )}
                    {lab === "pose" && (
                      <label className="spatial-pivot">
                        Rotate about{" "}
                        <select
                          aria-label="Rotation pivot"
                          value={base.pivot}
                          onChange={(e) =>
                            setBase({
                              ...base,
                              pivot: e.target.value as SpatialState["pivot"],
                            })
                          }
                        >
                          <option value="centre">Object centre</option>
                          <option value="world">World origin</option>
                        </select>
                      </label>
                    )}
                    <div className="spatial-transport">
                      <button
                        aria-label={
                          timeline.playing
                            ? "Pause spatial animation"
                            : "Play spatial animation"
                        }
                        onClick={timeline.toggle}
                      >
                        {timeline.playing ? "Pause" : "Play"}
                      </button>
                      <button
                        aria-label="Step spatial backward"
                        onClick={() => timeline.scrub(timeline.time - 0.05)}
                      >
                        − Step
                      </button>
                      <button
                        aria-label="Step spatial forward"
                        onClick={() => timeline.scrub(timeline.time + 0.05)}
                      >
                        + Step
                      </button>
                      <button onClick={() => preset("reset")}>
                        Reset spatial lab
                      </button>
                    </div>
                    <label className="spatial-time">
                      Yaw experiment time: {(timeline.time * 8).toFixed(2)} / 8
                      s
                      <input
                        aria-label="Spatial timeline"
                        type="range"
                        min="0"
                        max="1"
                        step="0.001"
                        value={timeline.time}
                        onChange={(e) => timeline.scrub(Number(e.target.value))}
                      />
                    </label>
                  </CollapsibleControls>
                </div>
              </div>
              <p className="spatial-legend">
                X red · Y green · Z blue · position cyan · local-origin
                displacement green · cross product purple · original body grey ·
                transformed body teal. W labels world axes; L labels local axes;
                B labels basis axes. P_W is world position and P − p is the
                displacement from the local origin. Drag to orbit; right-drag to
                pan; wheel to zoom.
              </p>
              <p className="spatial-legend">
                The timeline adds 90° of yaw over 8 seconds at 1× speed.
                Position offsets stay unchanged. In the coordinate labs, only
                the measuring frame moves.
              </p>
              <details className="spatial-view-options">
                <summary>Camera, overlays and exact presets</summary>
                <label>
                  Camera
                  <select
                    aria-label="Spatial camera view"
                    value={view.camera}
                    onChange={(e) =>
                      setView({
                        ...view,
                        camera: e.target.value as SpatialView["camera"],
                      })
                    }
                  >
                    {["Isometric", "Front", "Top", "Side"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Projection
                  <select
                    aria-label="Spatial projection"
                    value={view.projection}
                    onChange={(e) =>
                      setView({
                        ...view,
                        projection: e.target.value as SpatialView["projection"],
                      })
                    }
                  >
                    <option value="perspective">Perspective</option>
                    <option value="orthographic">Orthographic</option>
                  </select>
                </label>
                <label>
                  Playback speed
                  <select
                    aria-label="Spatial playback speed"
                    value={timeline.speed}
                    onChange={(e) => timeline.setSpeed(Number(e.target.value))}
                  >
                    {[0.25, 0.5, 1, 2].map((v) => (
                      <option key={v} value={v}>
                        {v}×
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Decimal places
                  <select
                    aria-label="Spatial precision"
                    value={precision}
                    onChange={(e) => setPrecision(Number(e.target.value))}
                  >
                    {[2, 3, 4, 6].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                {(["axes", "vectors", "geometry", "original"] as const).map(
                  (key) => (
                    <label key={key}>
                      <input
                        type="checkbox"
                        aria-label={`Show spatial ${key}`}
                        checked={view[key]}
                        onChange={(e) =>
                          setView({ ...view, [key]: e.target.checked })
                        }
                      />
                      {key}
                    </label>
                  ),
                )}
                <label>
                  <input
                    type="checkbox"
                    checked={showMath}
                    onChange={(e) => setShowMath(e.target.checked)}
                  />
                  Live equations
                </label>
                <div>
                  {[0, 30, 45, 60, 90, 180].map((v) => (
                    <button
                      key={v}
                      onClick={() => {
                        timeline.reset();
                        setBase({ ...base, yaw: (v * Math.PI) / 180 });
                      }}
                    >
                      Yaw {v}°
                    </button>
                  ))}
                </div>
              </details>
            </article>
            <article>
              <h3>Observe the same numerical state</h3>
              <dl className="spatial-readouts">
                <dt>
                  {lab === "pose" ? "Actual body centre" : "Fixed world point"}{" "}
                  (m)
                </dt>
                <dd data-testid="spatial-world">{vector(model.worldPoint)}</dd>
                {lab !== "handedness" && (
                  <>
                    <dt>
                      {lab === "pose"
                        ? "Body frame origin"
                        : "Measuring frame origin"}{" "}
                      (m)
                    </dt>
                    <dd>{vector(model.frameOrigin)}</dd>
                    <dt>Point in local frame (m)</dt>
                    <dd data-testid="spatial-local">{vector(model.local)}</dd>
                    <dt>Round-trip error (m)</dt>
                    <dd data-testid="spatial-roundtrip">
                      {model.roundTripError.toExponential(2)}
                    </dd>
                  </>
                )}
                <dt>Basis determinant</dt>
                <dd data-testid="spatial-determinant">
                  {f(model.determinant)} ·{" "}
                  {model.determinant > 0 ? "right-handed" : "left-handed"}
                </dd>
                <dt>Column lengths</dt>
                <dd>{model.lengths.map(f).join(", ")}</dd>
                <dt>Pairwise column dot products</dt>
                <dd>{model.dots.map(f).join(", ")}</dd>
                {lab === "handedness" && (
                  <>
                    <dt>{base.reverse ? "Y × X" : "X × Y"}</dt>
                    <dd data-testid="spatial-cross">{vector(model.product)}</dd>
                  </>
                )}
              </dl>
              {showMath && (
                <>
                  <h3>Live matrix and coordinate calculation</h3>
                  <div className="spatial-matrix">
                    <table aria-label="Live spatial transformation matrix">
                      <caption>
                        {lab === "handedness"
                          ? "Basis map (improper when reflected)"
                          : "Local/body coordinates → world coordinates"}{" "}
                        · 4×4
                      </caption>
                      <tbody>
                        {model.matrix.map((row, i) => (
                          <tr key={i}>
                            {row.map((n, j) => (
                              <td
                                className={
                                  i === 3
                                    ? "homogeneous"
                                    : j === 3
                                      ? "translation"
                                      : `basis-${j}`
                                }
                                key={j}
                              >
                                {f(n)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="spatial-formula">
                    {lab === "pose"
                      ? "World corner = actual centre + R × body offset"
                      : lab === "handedness"
                        ? "det A = X · (Y × Z)"
                        : "P_local = Rᵀ(P_world − frame origin)"}
                  </p>
                  {lab !== "pose" && lab !== "handedness" && (
                    <>
                      <p>
                        Subtract origins: {vector(model.worldPoint)} −{" "}
                        {vector(model.frameOrigin)} ={" "}
                        {vector(
                          model.worldPoint.map(
                            (x, i) => x - model.frameOrigin[i],
                          ) as Vec3,
                        )}{" "}
                        m.
                      </p>
                      <p>
                        Project onto local axes: Rᵀ × displacement ={" "}
                        {vector(model.local)} m.
                      </p>
                      <p>
                        Reconstruct world point: R × local + origin ={" "}
                        {vector(model.roundTrip)} m.
                      </p>
                    </>
                  )}
                </>
              )}
              <aside className="spatial-coach">
                <h3>State-aware local coach</h3>
                <p>
                  {lab === "pose"
                    ? `Your pivot is the ${base.pivot === "centre" ? "object centre" : "world origin"}. Body centre is ${vector(model.centre)} m. Compare pivots at a nonzero yaw; camera movement cannot change these numbers.`
                    : lab === "handedness"
                      ? `${base.reverse ? "Reversed" : "Standard"} cross-product order gives ${vector(model.product)}. ${base.reflect ? "Reflection changed the basis determinant to −1 while preserving lengths and right angles." : "The unreflected basis remains a proper rotation."}`
                      : `World point stays ${vector(model.worldPoint)} m while the local reading is ${vector(model.local)} m. ${norm3(model.local) < 1e-7 ? "The local origin is on the point: zero local coordinates do not mean the point moved to the world origin." : "Move the local origin onto the point to make its local coordinates zero."}`}
                </p>
                <button
                  onClick={() =>
                    preset(
                      lab === "pose"
                        ? "world-pivot"
                        : lab === "handedness"
                          ? "reflect"
                          : "origin-on-point",
                    )
                  }
                >
                  {lab === "pose"
                    ? "Compare world pivot"
                    : lab === "handedness"
                      ? "Demonstrate reflection"
                      : "Origin onto object"}
                </button>
                <small>
                  Guidance uses the displayed experiment values. This is local
                  guidance, not a connected AI tutor.
                </small>
              </aside>
            </article>
          </div>
        </>
      )}
      {stage === "Experiment" && (
        <SceneTutor
          context={{
            version: 1,
            labId: lab,
            concept: lesson.title,
            parameters: state,
            results: {
              local: model.local,
              worldPoint: model.worldPoint,
              centre: model.centre,
              matrix: model.matrix,
              determinant: model.determinant,
              crossProduct: model.product,
              roundTripError: model.roundTripError,
            },
            view: { ...view, timeline: timeline.time },
            guidance: experimentGuidance(lab),
            prediction,
            recentMistakes: book.attempts
              .filter((a) => a.lab === lab && !a.passed)
              .slice(-3)
              .map((a) => a.note),
            explanation: (book.notes[lab] || "").slice(0, 2000),
          }}
        />
      )}
      {stage === "Worked derivation" && (
        <article>
          <span className="adept-letter">E · Worked example</span>
          <h3>Follow the physical operation before the notation</h3>
          <ol>
            {lesson.example.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <button
            onClick={() => {
              preset(lab === "handedness" ? "reflect" : "yaw90");
              setStage("Experiment");
            }}
          >
            Load the worked example in 3D
          </button>
          <details open>
            <summary>
              Current experiment values, updated from the same state
            </summary>
            <p>
              Yaw {f(state.yaw)} rad · frame/body origin{" "}
              {vector(model.frameOrigin)} m.
            </p>
            <p>
              {lab === "handedness"
                ? `Cross product ${vector(model.product)}, determinant ${f(model.determinant)}.`
                : lab === "pose"
                  ? `Current centre ${vector(model.centre)} m using the ${base.pivot} pivot.`
                  : `Current point ${vector(model.worldPoint)} m → local ${vector(model.local)} m → reconstructed ${vector(model.roundTrip)} m.`}
            </p>
            <button onClick={() => setStage("Experiment")}>
              Change parameters and return here
            </button>
          </details>
          <span className="adept-letter">P · Plain English</span>
          <p>{lesson.plain}</p>
          <span className="adept-letter">
            T · Technical definition and derivation
          </span>
          <h3>Construct each relationship</h3>
          <ol>
            {lesson.steps.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          {lesson.technical.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <details>
            <summary>Python reference: reconstruct before revealing</summary>
            <pre>{lesson.python}</pre>
            <p>
              Standard-library reference only. Use it to review your own
              implementation. The spatial exercises are not connected to the
              Docker grader yet.
            </p>
          </details>
        </article>
      )}
      <aside className="spatial-insight">
        <span className="adept-letter">I · Fundamental insight</span>
        <h3>{lesson.insight}</h3>
        <button
          onClick={() =>
            setBook((b) => ({
              ...b,
              bookmarks: b.bookmarks.includes(lab)
                ? b.bookmarks.filter((x) => x !== lab)
                : [...b.bookmarks, lab],
            }))
          }
        >
          {book.bookmarks.includes(lab)
            ? "Bookmarked insight"
            : "Bookmark insight"}
        </button>
        <p>
          Verify it in the visual experiment, reproduce the numerical example,
          then explain it in your own words.
        </p>
      </aside>
      {stage === "Mastery evidence" && (
        <article>
          <span className="adept-letter">
            M · Predict, test, explain and transfer
          </span>
          <p>
            Reading and slider activity earn no mastery. Numerical checks are
            formative; explanation and code drafts need human review. No
            complete-mastery label is assigned here.
          </p>
          <h3>Predict → manipulate → observe → calculate</h3>
          <p>{question}</p>
          <label>
            Your prediction
            <input
              aria-label="Spatial prediction"
              type="number"
              step="any"
              value={prediction}
              onChange={(e) => setPrediction(e.target.value)}
            />
          </label>
          <button disabled={!prediction.trim()} onClick={runPrediction}>
            Run predicted experiment
          </button>
          <button onClick={() => setStage("Experiment")}>
            Inspect observed geometry
          </button>
          <h3>Diagnose a misconception</h3>
          <p>{lesson.misconception}</p>
          <select
            aria-label="Spatial diagnosis"
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
          >
            <option value="">Choose the correct interpretation</option>
            {lesson.diagnoses.map((text, i) => (
              <option key={text} value={i}>
                {text}
              </option>
            ))}
          </select>
          <button
            disabled={!diagnosis}
            onClick={() => {
              const pass = Number(diagnosis) === lesson.diagnosis;
              attempt(
                "diagnosis",
                pass,
                pass ? "Diagnostic distinction verified" : lesson.misconception,
              );
              setFeedback(
                `${pass ? "Interpretation verified." : "Revisit the distinction."} ${lesson.repair}`,
              );
            }}
          >
            Check diagnosis
          </button>
          <h3>Transfer to an unfamiliar case</h3>
          <p>{transferQuestion}</p>
          <input
            aria-label="Spatial transfer answer"
            type="number"
            step="any"
            value={transfer}
            disabled={submitted}
            onChange={(e) => setTransfer(e.target.value)}
          />
          <button
            disabled={submitted || !transfer.trim()}
            onClick={checkTransfer}
          >
            Check spatial transfer
          </button>
          <button
            onClick={() => {
              setSeed(seed + 1);
              setSubmitted(false);
              setTransfer("");
              setFeedback("");
            }}
          >
            New transfer case
          </button>
          <h3>Explain independently</h3>
          <p>
            Explain what changed, what stayed physically fixed, how you chose
            the axes or pivot, and why the result has its sign and units.
          </p>
          <textarea
            aria-label="Spatial explanation"
            rows={5}
            maxLength={20000}
            value={book.notes[lab] || ""}
            onChange={(e) =>
              setBook({
                ...book,
                notes: { ...book.notes, [lab]: e.target.value },
              })
            }
          />
          <h3>Implement the relationship in Python</h3>
          <p>
            Write your own matrix/vector implementation. Include a known-case
            check and a round-trip or rigidity assertion. This draft is saved
            but not executed or graded.
          </p>
          <textarea
            className="workshop-code"
            aria-label="Spatial Python draft"
            rows={7}
            maxLength={16000}
            spellCheck={false}
            value={book.code[lab] || ""}
            onChange={(e) =>
              setBook({
                ...book,
                code: { ...book.code, [lab]: e.target.value },
              })
            }
          />
          <h3>Evidence checklist</h3>
          <ul>
            <li>
              Prediction:{" "}
              {proved("prediction") ? "numerically verified" : "pending"}
            </li>
            <li>Diagnosis: {proved("diagnosis") ? "verified" : "pending"}</li>
            <li>
              Numerical transfer: {proved("transfer") ? "verified" : "pending"}
            </li>
            <li>
              Explanation:{" "}
              {book.notes[lab]?.trim() ? "saved, ungraded" : "pending"}
            </li>
            <li>
              Implementation:{" "}
              {book.code[lab]?.trim() ? "draft saved, ungraded" : "pending"}
            </li>
            <li>
              Delayed retention: not assessed by this spatial slice; the
              existing 2R retrieval schedule remains available.
            </li>
          </ul>
          <details>
            <summary>
              Attempt and misconception history ({attempts.length})
            </summary>
            {attempts
              .slice(-20)
              .reverse()
              .map((a, i) => (
                <p key={i}>
                  <strong>
                    {a.passed ? "Verified" : "Needs review"} · {a.kind}
                  </strong>{" "}
                  · {new Date(a.at).toLocaleString()}
                  <br />
                  {a.note}
                </p>
              ))}
          </details>
        </article>
      )}
      {feedback && (
        <p role="status" className="workshop-feedback">
          {feedback}
        </p>
      )}
    </section>
  );
}
