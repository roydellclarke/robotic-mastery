"use client";
import dynamic from "next/dynamic";
import SceneTutor, { ExperimentGuide } from "../SceneTutor";
import { experimentGuidance } from "../../lib/experiment-guides";
import { useEffect, useState } from "react";
import {
  evaluateTransform,
  initialTransform,
  sampleTransform,
  transformIds,
  transformChallenge,
  transformStorageKey,
  loadTransformNotebook,
  emptyTransformNotebook,
  type TransformLab,
  type TransformState,
  type TransformEvidence,
  type TransformNotebook,
} from "../../lib/transforms";
import { transformLessons } from "../../lib/transform-lessons";
import type { SpatialView } from "./SpatialScene";
import type { Vec3 } from "../../lib/spatial";
import { useLabTimeline } from "./useLabTimeline";
import SpatialParameter from "./SpatialParameter";
import MatrixDisplay from "./MatrixDisplay";
import CollapsibleControls from "../CollapsibleControls";
import LabBoundary from "../LabBoundary";
const Scene = dynamic(() => import("./TransformScene"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading">Loading matrix experiment…</div>
  ),
});
type Stage =
  "Why & analogy" | "Experiment" | "Worked derivation" | "Mastery evidence";
function exampleState(lab: TransformLab): TransformState {
  const s = initialTransform();
  if (lab === "linear") {
    s.matrix = [
      [1, 0.5, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    s.point = [1, 2, 0];
  } else if (lab === "rotation" || lab === "columns") s.yaw = Math.PI / 2;
  else if (lab === "translation") s.translation = [1, -0.5, 0.2];
  else if (lab === "scaling") s.scale = [2, 1, 1];
  else if (lab === "shear") s.shear = [1, 0, 0];
  else if (lab === "orthogonality") {
    s.compareShear = true;
    s.undoTranspose = true;
    s.point = [1, 0, 0];
  }
  return s;
}
function diagnostic(lab: TransformLab) {
  const s = exampleState(lab);
  let prompt = "",
    options: string[] = [],
    correct = 0;
  switch (lab) {
    case "linear":
      s.matrix = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 0],
      ];
      prompt =
        "The matrix collapses Z and has determinant zero. What can you conclude?";
      options = [
        "Every target has a unique inverse",
        "At least one independent direction is lost",
      ];
      correct = 1;
      break;
    case "rotation":
      s.yaw = -Math.PI / 2;
      prompt = "A −90° proper Z rotation has determinant +1. Classify it.";
      options = [
        "Proper rotation in the negative direction",
        "Reflection because the angle is negative",
      ];
      break;
    case "translation":
      prompt =
        "A nonzero translation moves the zero point. Classify the ordinary Cartesian map.";
      options = ["Affine, but not a pure linear map", "Pure 3×3 linear map"];
      break;
    case "scaling":
      prompt =
        "With factors [2,1,1], X and Y remain perpendicular. What does that establish?";
      options = [
        "Every angle is preserved",
        "This particular angle is preserved; other angles can change",
      ];
      correct = 1;
      break;
    case "shear":
      prompt =
        "The XY shear has determinant +1, but its axis angle is 45°. Classify it.";
      options = ["Proper rotation", "Volume-preserving shear"];
      correct = 1;
      break;
    case "reflection":
      prompt =
        "Columns are perpendicular unit vectors and determinant is −1. Classify the map.";
      options = ["Orthogonal, but not a proper rotation", "Proper rotation"];
      break;
    case "columns":
      s.point = [1, 0, 0];
      prompt = "Multiplying R by [1,0,0] selects which physical quantity?";
      options = [
        "The first row of R",
        "The image of the X unit vector: column one",
      ];
      correct = 1;
      break;
    case "orthogonality":
      prompt = "When does a transpose equal the inverse?";
      options = [
        "Whenever determinant equals +1",
        "When the matrix is orthogonal",
      ];
      correct = 1;
  }
  return { state: s, prompt, options, correct };
}
export default function TransformAcademy() {
  const [lab, setLab] = useState<TransformLab>("linear"),
    [base, setBase] = useState(initialTransform),
    [stage, setStage] = useState<Stage>("Why & analogy"),
    [expanded, setExpanded] = useState(true),
    [group, setGroup] = useState<"map" | "point">("map");
  const [view, setView] = useState<SpatialView>({
      camera: "Isometric",
      projection: "perspective",
      axes: true,
      vectors: true,
      geometry: true,
      original: true,
    }),
    [precision, setPrecision] = useState(3),
    [showMath, setShowMath] = useState(true);
  const timeline = useLabTimeline(),
    state = sampleTransform(lab, base, timeline.time),
    m = evaluateTransform(lab, state),
    lesson = transformLessons[lab];
  const [book, setBook] = useState<TransformNotebook>(emptyTransformNotebook),
    [loaded, setLoaded] = useState(false),
    [storageError, setStorageError] = useState(""),
    [prediction, setPrediction] = useState(""),
    [answer, setAnswer] = useState(""),
    [choice, setChoice] = useState(""),
    [seed, setSeed] = useState(1),
    [submitted, setSubmitted] = useState(false),
    [feedback, setFeedback] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("lab");
    if (transformIds.includes(id as TransformLab)) setLab(id as TransformLab);
    try {
      setBook(loadTransformNotebook(localStorage.getItem(transformStorageKey)));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded)
      try {
        localStorage.setItem(transformStorageKey, JSON.stringify(book));
        setStorageError("");
      } catch {
        setStorageError(
          "Browser storage is unavailable. Export your evidence before leaving.",
        );
      }
  }, [book, loaded]);
  function edit(update: Partial<TransformState>) {
    timeline.reset();
    setBase({ ...state, ...update });
  }
  function load(s: TransformState) {
    timeline.reset();
    setBase(structuredClone(s));
  }
  function select(id: TransformLab) {
    setLab(id);
    load(initialTransform());
    setStage("Why & analogy");
    setFeedback("");
    setPrediction("");
    setAnswer("");
    setChoice("");
    setSubmitted(false);
    setGroup("map");
    history.replaceState(null, "", `/?view=spatial&lab=${id}`);
  }
  const f = (n: number) =>
      Math.abs(n) < 1e-10 ? (0).toFixed(precision) : n.toFixed(precision),
    v = (p: Vec3) => `[${p.map(f).join(", ")}]`,
    degrees = (x: number) => (x * 180) / Math.PI;
  function record(
    kind: TransformEvidence["kind"],
    value: number,
    expected: number,
    snapshot: TransformState,
  ) {
    const passed = Math.abs(value - expected) < 0.005;
    setBook((b) => ({
      ...b,
      attempts: [
        ...b.attempts,
        {
          lab,
          kind,
          passed,
          at: Date.now(),
          answer: value,
          expected,
          state: structuredClone(snapshot),
          ...(!passed ? { misconception: lesson.misconception } : {}),
        },
      ],
    }));
    return passed;
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(book, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "matrix-laboratory-evidence.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const trial = transformChallenge(lab, seed),
    predictionCase = transformChallenge(lab, 0),
    diagnosis = diagnostic(lab),
    attempts = book.attempts.filter((a) => a.lab === lab);
  const angleText = (x: number | null) =>
    x === null ? "undefined: collapsed direction" : `${f(degrees(x))}°`;
  return (
    <section className="spatial-academy transform-academy">
      <header>
        <span className="eyebrow">
          SPATIAL LABORATORIES 5–12 · ACTUAL MATRIX MAPS
        </span>
        <h1>See what a matrix does</h1>
        <p>
          Compare the original grey grid and object with the teal mapped
          geometry. Every displayed vertex, column, coordinate and diagnostic
          comes from the same matrix.
        </p>
        <p>
          <a href="/?view=spatial">Return to spatial foundations 1–4</a>
        </p>
        <button onClick={download}>Export matrix evidence</button>
      </header>
      <nav
        aria-label="Matrix laboratory collection"
        className="spatial-selector"
      >
        {transformIds.map((id) => (
          <button
            key={id}
            className={lab === id ? "active" : ""}
            onClick={() => select(id)}
          >
            {transformLessons[id].number}. {transformLessons[id].title}
          </button>
        ))}
      </nav>
      <h2>{lesson.title}</h2>
      <p>
        <a href={`/?lesson=${lesson.course}`}>Related course reading</a> ·{" "}
        <a href="/?view=spatial&lab=frame-change">
          Compare a passive frame change
        </a>
      </p>
      <nav className="spatial-tabs" aria-label="Matrix learning stages">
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
              timeline.setPlaying(false);
              setStage(name);
              setFeedback("");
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
          <p>{lesson.why}</p>
          <p>{lesson.role}</p>
          <dl className="spatial-relevance">
            <dt>Builds on</dt>
            <dd>{lesson.prior}</dd>
            <dt>Unlocks</dt>
            <dd>{lesson.next}</dd>
          </dl>
          <span className="adept-letter">A · Analogy</span>
          <p>{lesson.analogy}</p>
          <p className="adept-boundary">
            <strong>Where the analogy stops:</strong> {lesson.boundary}
          </p>
          <button onClick={() => setStage("Experiment")}>
            Show me: open the matrix experiment
          </button>
        </article>
      )}
      {stage === "Experiment" && (
        <>
          <ExperimentGuide
            guidance={experimentGuidance(lab)}
            onSetup={() => load(exampleState(lab))}
          />
          <div className="spatial-intent">
            <span className="adept-letter">D · Diagram and intervention</span>
            <p>{lesson.plain}</p>
            <p>
              p is the input point in metres; A is the 3×3 dimensionless matrix;
              t is a translation in metres. This scene applies the active map
              p′=A p+t in a fixed world frame.
            </p>
          </div>
          <div className="spatial-experiment-grid">
            <article>
              <div
                className="spatial-interaction"
                data-testid="transform-interaction"
                data-controls-collapsed={!expanded}
              >
                <div
                  className="spatial-canvas"
                  role="img"
                  aria-label={`${lesson.title}: live mapped geometry`}
                >
                  <LabBoundary>
                    <Scene lab={lab} state={state} view={view} />
                  </LabBoundary>
                  <div className="spatial-hud" data-testid="transform-hud">
                    <span>
                      {lab === "orthogonality" && state.undoTranspose
                        ? "Scene shows Aᵀ A p"
                        : "Mapped point p′ (m)"}{" "}
                      · det A = {f(m.det)}
                    </span>
                    <strong>{v(m.displayPoint)}</strong>
                  </div>
                </div>
                <div
                  className="spatial-controls"
                  data-testid="transform-controls"
                >
                  <CollapsibleControls
                    expanded={expanded}
                    onToggle={() => setExpanded((x) => !x)}
                  >
                    <div className="spatial-control-tabs">
                      <button
                        className={group === "map" ? "active" : ""}
                        onClick={() => setGroup("map")}
                      >
                        Map controls
                      </button>
                      <button
                        className={group === "point" ? "active" : ""}
                        onClick={() => setGroup("point")}
                      >
                        Input point / weights
                      </button>
                    </div>
                    {group === "point" ? (
                      <div className="spatial-control-grid">
                        {state.point.map((x, i) => (
                          <SpatialParameter
                            key={i}
                            label={`p${i + 1} (m)`}
                            inputLabel={`Input point ${i + 1} exact`}
                            sliderLabel={`Input point ${i + 1}`}
                            value={x}
                            min={-2.5}
                            max={2.5}
                            step={0.01}
                            onChange={(value) =>
                              edit({
                                point: state.point.map((a, k) =>
                                  k === i ? value : a,
                                ) as Vec3,
                              })
                            }
                          />
                        ))}
                      </div>
                    ) : lab === "linear" ? (
                      <div className="matrix-entry-grid">
                        {state.matrix.flatMap((row, i) =>
                          row.map((x, j) => (
                            <label key={`${i}${j}`}>
                              A{i + 1}
                              {j + 1}
                              <input
                                aria-label={`Matrix entry ${i + 1} ${j + 1}`}
                                type="number"
                                min="-3"
                                max="3"
                                step="0.1"
                                value={Number(x.toFixed(6))}
                                onChange={(e) => {
                                  const value = e.target.valueAsNumber;
                                  if (
                                    e.target.value !== "" &&
                                    Number.isFinite(value)
                                  )
                                    edit({
                                      matrix: state.matrix.map((r, k) =>
                                        r.map((a, l) =>
                                          k === i && l === j
                                            ? Math.max(-3, Math.min(3, value))
                                            : a,
                                        ),
                                      ),
                                    });
                                }}
                              />
                            </label>
                          )),
                        )}
                      </div>
                    ) : lab === "translation" ? (
                      <div className="spatial-control-grid">
                        {state.translation.map((x, i) => (
                          <SpatialParameter
                            key={i}
                            label={`t${["X", "Y", "Z"][i]} (m)`}
                            inputLabel={`Translation ${i + 1} exact`}
                            sliderLabel={`Translation ${i + 1}`}
                            value={x}
                            min={-3}
                            max={3}
                            step={0.01}
                            onChange={(value) =>
                              edit({
                                translation: state.translation.map((a, k) =>
                                  k === i ? value : a,
                                ) as Vec3,
                              })
                            }
                          />
                        ))}
                      </div>
                    ) : lab === "scaling" ? (
                      <>
                        <label>
                          <input
                            type="checkbox"
                            aria-label="Uniform scaling"
                            checked={state.uniform}
                            onChange={(e) =>
                              edit({
                                uniform: e.target.checked,
                                ...(e.target.checked
                                  ? {
                                      scale: [
                                        state.scale[0],
                                        state.scale[0],
                                        state.scale[0],
                                      ] as Vec3,
                                    }
                                  : {}),
                              })
                            }
                          />
                          Link all scale factors
                        </label>
                        <div className="spatial-control-grid">
                          {state.scale.map((x, i) => (
                            <SpatialParameter
                              key={i}
                              label={`Scale ${["X", "Y", "Z"][i]}`}
                              inputLabel={`Scale ${i + 1} exact`}
                              sliderLabel={`Scale ${i + 1}`}
                              value={x}
                              min={0.2}
                              max={3}
                              step={0.01}
                              onChange={(value) =>
                                edit({
                                  scale: state.uniform
                                    ? [value, value, value]
                                    : (state.scale.map((a, k) =>
                                        k === i ? value : a,
                                      ) as Vec3),
                                })
                              }
                            />
                          ))}
                        </div>
                      </>
                    ) : lab === "shear" ? (
                      <div className="spatial-control-grid">
                        {state.shear.map((x, i) => (
                          <SpatialParameter
                            key={i}
                            label={`Shear ${["XY", "XZ", "YZ"][i]}`}
                            inputLabel={`Shear ${i + 1} exact`}
                            sliderLabel={`Shear ${i + 1}`}
                            value={x}
                            min={-2}
                            max={2}
                            step={0.01}
                            onChange={(value) =>
                              edit({
                                shear: state.shear.map((a, k) =>
                                  k === i ? value : a,
                                ) as Vec3,
                              })
                            }
                          />
                        ))}
                      </div>
                    ) : (
                      <>
                        <div className="spatial-control-grid">
                          {(["roll", "pitch", "yaw"] as const).map((key) => (
                            <SpatialParameter
                              key={key}
                              label={`${key} (°)`}
                              inputLabel={`Matrix ${key} exact`}
                              sliderLabel={`Matrix ${key}`}
                              value={degrees(state[key])}
                              min={-180}
                              max={180}
                              step={1}
                              onChange={(value) =>
                                edit({ [key]: (value * Math.PI) / 180 })
                              }
                            />
                          ))}
                        </div>
                        {lab === "reflection" && (
                          <div className="transform-special">
                            <label>
                              Mirror plane
                              <select
                                aria-label="Reflection plane"
                                value={state.plane}
                                onChange={(e) =>
                                  edit({
                                    plane: e.target
                                      .value as TransformState["plane"],
                                    properComparison: false,
                                  })
                                }
                              >
                                {["XY", "XZ", "YZ"].map((plane) => (
                                  <option key={plane}>{plane}</option>
                                ))}
                              </select>
                            </label>
                            <label>
                              <input
                                type="checkbox"
                                aria-label="Compare proper rotation"
                                checked={state.properComparison}
                                onChange={(e) =>
                                  edit({ properComparison: e.target.checked })
                                }
                              />
                              Show R instead of R F
                            </label>
                          </div>
                        )}
                        {lab === "columns" && (
                          <label>
                            Highlighted column
                            <select
                              aria-label="Highlighted matrix column"
                              value={state.column}
                              onChange={(e) =>
                                edit({
                                  column: Number(e.target.value) as 0 | 1 | 2,
                                })
                              }
                            >
                              {[0, 1, 2].map((i) => (
                                <option value={i} key={i}>
                                  {i + 1} · {["X", "Y", "Z"][i]} image
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                        {lab === "orthogonality" && (
                          <div className="transform-special">
                            <label>
                              <input
                                type="checkbox"
                                aria-label="Nonorthogonal shear comparison"
                                checked={state.compareShear}
                                onChange={(e) =>
                                  edit({ compareShear: e.target.checked })
                                }
                              />
                              Include nonorthogonal shear
                            </label>
                            <label>
                              <input
                                type="checkbox"
                                aria-label="Apply transpose after map"
                                checked={state.undoTranspose}
                                onChange={(e) =>
                                  edit({ undoTranspose: e.target.checked })
                                }
                              />
                              Apply Aᵀ after A
                            </label>
                          </div>
                        )}
                      </>
                    )}
                    <div className="spatial-transport">
                      <button
                        onClick={timeline.toggle}
                        aria-label={
                          timeline.playing
                            ? "Pause matrix animation"
                            : "Play matrix animation"
                        }
                      >
                        {timeline.playing ? "Pause" : "Play"}
                      </button>
                      <button
                        aria-label="Step matrix backward"
                        onClick={() => timeline.scrub(timeline.time - 0.05)}
                      >
                        − Step
                      </button>
                      <button
                        aria-label="Step matrix forward"
                        onClick={() => timeline.scrub(timeline.time + 0.05)}
                      >
                        + Step
                      </button>
                      <button onClick={() => load(initialTransform())}>
                        Reset matrix lab
                      </button>
                    </div>
                    <label className="spatial-time">
                      Experiment time: {(timeline.time * 8).toFixed(2)} / 8 s
                      <input
                        aria-label="Matrix timeline"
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
                Grey: original grid/object. Teal: mapped geometry. Cyan:
                position vector. X red, Y green, Z blue; mapped basis is
                labelled B. Yellow marks the selected column or point.
              </p>
              <p className="spatial-legend">
                {lesson.animation} Changing a parameter restarts the timeline
                from the visible state. Camera changes do not alter the map.
              </p>
              <details>
                <summary>Presets, camera, overlays and precision</summary>
                <button onClick={() => load(exampleState(lab))}>
                  Load worked preset
                </button>
                {lab === "linear" && (
                  <button
                    onClick={() => {
                      const s = initialTransform();
                      s.matrix = [
                        [1, 0, 0],
                        [0, 1, 0],
                        [0, 0, 0],
                      ];
                      load(s);
                    }}
                  >
                    Singular matrix preset (lab 5)
                  </button>
                )}
                {(lab === "rotation" ||
                  lab === "columns" ||
                  lab === "reflection" ||
                  lab === "orthogonality") && (
                  <div>
                    {[0, 30, 45, 60, 90, 180, -90].map((q) => (
                      <button
                        key={q}
                        onClick={() => edit({ yaw: (q * Math.PI) / 180 })}
                      >
                        Yaw {q}°
                      </button>
                    ))}
                  </div>
                )}
                {lab === "scaling" && (
                  <button
                    onClick={() => {
                      const s = initialTransform();
                      s.scale = [2, 2, 2];
                      s.uniform = true;
                      load(s);
                    }}
                  >
                    Uniform scale ×2
                  </button>
                )}
                {lab === "reflection" && (
                  <button
                    onClick={() => {
                      const s = initialTransform();
                      s.properComparison = true;
                      s.yaw = Math.PI / 2;
                      load(s);
                    }}
                  >
                    Proper +90° comparison
                  </button>
                )}
                <label>
                  View
                  <select
                    aria-label="Matrix camera view"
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
                    aria-label="Matrix projection"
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
                    aria-label="Matrix playback speed"
                    value={timeline.speed}
                    onChange={(e) => timeline.setSpeed(Number(e.target.value))}
                  >
                    {[0.25, 0.5, 1, 2].map((x) => (
                      <option key={x} value={x}>
                        {x}×
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Decimal places
                  <select
                    aria-label="Matrix precision"
                    value={precision}
                    onChange={(e) => setPrecision(Number(e.target.value))}
                  >
                    {[2, 3, 4, 6].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                {(["axes", "vectors", "geometry", "original"] as const).map(
                  (key) => (
                    <label key={key}>
                      <input
                        type="checkbox"
                        checked={view[key]}
                        aria-label={`Show matrix ${key}`}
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
                  Show live equations
                </label>
              </details>
            </article>
            <article>
              <h3>Read the actual map</h3>
              <dl className="spatial-readouts">
                <dt>Input point p (m)</dt>
                <dd>{v(state.point)}</dd>
                <dt>A p+t (m)</dt>
                <dd data-testid="matrix-output">{v(m.output)}</dd>
                <dt>Image of the origin (m)</dt>
                <dd data-testid="matrix-origin">{v(m.origin)}</dd>
                <dt>Determinant (signed volume factor)</dt>
                <dd data-testid="matrix-determinant">{f(m.det)}</dd>
                <dt>Classification</dt>
                <dd data-testid="matrix-classification">
                  {m.properRotation
                    ? "Proper rotation"
                    : m.orthogonality < 1e-8
                      ? "Orthogonal, improper"
                      : Math.abs(m.det) < 1e-10
                        ? "Singular linear map"
                        : "Nonorthogonal map"}
                  {lab === "translation" && " + translation"}
                </dd>
              </dl>
              {showMath && (
                <>
                  <MatrixDisplay
                    precision={precision}
                    matrix={m.a}
                    label="Matrix A"
                    selectedColumn={
                      lab === "columns" ? state.column : undefined
                    }
                  />
                  <p className="spatial-formula">
                    p′ = A p + t = {v(m.output)} m
                  </p>
                  {lab === "translation" && (
                    <>
                      <MatrixDisplay
                        precision={precision}
                        matrix={m.matrix4}
                        label="Homogeneous translation matrix"
                      />
                      <p>
                        The top-left block is identity: orientation stays
                        unchanged. The translation column moves the zero point
                        to {v(m.origin)} m.
                      </p>
                    </>
                  )}
                  {lab === "columns" && (
                    <>
                      <p data-testid="selected-column">
                        Selected column {state.column + 1}:{" "}
                        {v(m.columns[state.column])} (dimensionless).
                      </p>
                      <p data-testid="column-sum">
                        {state.point
                          .map((x, i) => `${f(x)} × ${v(m.columns[i])}`)
                          .join(" + ")}{" "}
                        = {v(m.output)} m.
                      </p>
                    </>
                  )}
                  {lab === "orthogonality" && (
                    <>
                      <MatrixDisplay
                        precision={precision}
                        matrix={m.ata}
                        label="Transpose product Aᵀ A"
                      />
                      <p data-testid="transpose-result">
                        Aᵀ(A p) = {v(m.transposeResult)} m.
                      </p>
                      <p data-testid="transpose-error">
                        Transpose round-trip error: {f(m.transposeError)} m.
                      </p>
                      <p>
                        True inverse round-trip error:{" "}
                        {m.roundTripError === null
                          ? "Unavailable: singular map"
                          : m.roundTripError.toExponential(2) + " m"}
                        .
                      </p>
                      <p>
                        The scene currently applies{" "}
                        {state.undoTranspose ? "Aᵀ A" : "A"}; the diagnostics
                        below describe the original A.
                      </p>
                    </>
                  )}
                </>
              )}
              <details
                open={
                  lab === "scaling" ||
                  lab === "shear" ||
                  lab === "orthogonality"
                }
              >
                <summary>Lengths, angles, area and volume</summary>
                <dl className="spatial-readouts">
                  <dt>Basis-column length multipliers (originally 1)</dt>
                  <dd>{m.lengths.map(f).join(", ")}</dd>
                  <dt>Pairwise column dots (originally 0)</dt>
                  <dd>{m.dots.map(f).join(", ")}</dd>
                  <dt>X–Y axis angle (originally 90°)</dt>
                  <dd data-testid="axis-angle">{angleText(m.axisAngle)}</dd>
                  <dt>Diagonal angle (originally 60°)</dt>
                  <dd data-testid="diagonal-angle">
                    {angleText(m.diagonalAngle)}
                  </dd>
                  <dt>XY area multiplier</dt>
                  <dd>{f(m.areaXY)}</dd>
                  <dt>Volume multiplier</dt>
                  <dd data-testid="volume-factor">{f(m.volume)}</dd>
                  <dt>Original point distance from its origin (m)</dt>
                  <dd>{f(m.pointLengthBefore)}</dd>
                  <dt>Mapped point distance from the mapped origin (m)</dt>
                  <dd>{f(m.pointLengthAfter)}</dd>
                  <dt>Orthogonality residual ||AᵀA−I||</dt>
                  <dd data-testid="orthogonality-residual">
                    {f(m.orthogonality)}
                  </dd>
                </dl>
              </details>
              <aside className="spatial-coach">
                <h3>Inspect the relationship</h3>
                <p>
                  {Math.abs(m.det) < 1e-10
                    ? "A direction is collapsed: a unique inverse is unavailable. An angle involving a zero vector is undefined."
                    : lesson.repair}
                </p>
                <button onClick={() => load(exampleState(lab))}>
                  Demonstrate this distinction
                </button>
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
              matrix: m.a,
              point: m.output,
              displayPoint: m.displayPoint,
              determinant: m.det,
              transposeResult: m.transposeResult,
              properRotation: m.properRotation,
            },
            view: { ...view, timeline: timeline.time },
            guidance: experimentGuidance(lab),
            prediction,
            explanation: (book.notes[lab] || "").slice(0, 2000),
            action: {
              id: "guided-experiment",
              label: "Load this lab’s worked setup",
            },
          }}
          onSetup={() => load(exampleState(lab))}
        />
      )}
      {stage === "Worked derivation" && (
        <article>
          <span className="adept-letter">E · Worked example</span>
          <ol>
            {lesson.example.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <button
            onClick={() => {
              load(exampleState(lab));
              setStage("Experiment");
            }}
          >
            Load and manipulate the worked example
          </button>
          <p>
            Current experiment: input {v(state.point)} m → output {v(m.output)}{" "}
            m, determinant {f(m.det)}. Return here after changing parameters to
            compare with the fixed worked case above.
          </p>
          <span className="adept-letter">P · Plain English</span>
          <p>{lesson.plain}</p>
          <span className="adept-letter">
            T · Derivation, notation and assumptions
          </span>
          <ol>
            {lesson.steps.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          {lesson.technical.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <details>
            <summary>Python reconstruction reference</summary>
            <pre>{lesson.python}</pre>
            <p>
              Write your own known-case and invariant checks before comparing.
              This reference and saved drafts are not execution results.
            </p>
          </details>
        </article>
      )}
      <aside className="spatial-insight">
        <span className="adept-letter">I · Fundamental insight</span>
        <h3>{lesson.insight}</h3>
        <p>
          Verify this claim in the experiment and reproduce a numerical example.
          Reading it grants no mastery.
        </p>
      </aside>
      {stage === "Mastery evidence" && (
        <article>
          <span className="adept-letter">M · Evidence of understanding</span>
          <p>
            Predict, observe, calculate, explain and implement. Numerical checks
            are formative; explanations and code drafts are saved for review,
            not automatically graded.
          </p>
          <h3>Predict before applying the map</h3>
          <p>{predictionCase.prompt}</p>
          <input
            aria-label="Matrix prediction"
            type="number"
            step="any"
            value={prediction}
            onChange={(e) => setPrediction(e.target.value)}
          />
          <button
            disabled={!prediction.trim()}
            onClick={() => {
              if (!Number.isFinite(Number(prediction))) return;
              const pass = record(
                "prediction",
                Number(prediction),
                predictionCase.expected,
                predictionCase.state,
              );
              load(predictionCase.state);
              setFeedback(
                `${pass ? "Prediction verified." : "Compare your prediction with the result."} Observed: ${f(predictionCase.expected)} ${predictionCase.unit}. ${lesson.repair}`,
              );
            }}
          >
            Run matrix prediction
          </button>
          <button onClick={() => setStage("Experiment")}>
            Inspect observed map
          </button>
          <h3>Diagnose the distinction</h3>
          <p>{diagnosis.prompt}</p>
          <select
            aria-label="Matrix diagnosis"
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
          >
            <option value="">Choose an interpretation</option>
            {diagnosis.options.map((x, i) => (
              <option key={x} value={i}>
                {x}
              </option>
            ))}
          </select>
          <button
            disabled={!choice}
            onClick={() => {
              const pass = record(
                "diagnosis",
                Number(choice),
                diagnosis.correct,
                diagnosis.state,
              );
              load(diagnosis.state);
              setFeedback(
                `${pass ? "Diagnosis verified." : "Revisit the model assumptions."} ${lesson.repair}`,
              );
            }}
          >
            Check matrix diagnosis
          </button>
          <h3>Transfer to another configuration</h3>
          <p>{trial.prompt}</p>
          <input
            aria-label="Matrix transfer answer"
            type="number"
            step="any"
            value={answer}
            disabled={submitted}
            onChange={(e) => setAnswer(e.target.value)}
          />
          <button
            disabled={submitted || !answer.trim()}
            onClick={() => {
              if (!Number.isFinite(Number(answer))) return;
              const pass = record(
                "transfer",
                Number(answer),
                trial.expected,
                trial.state,
              );
              setSubmitted(true);
              setFeedback(
                `${pass ? "Numerical transfer verified." : "Reconstruct the operation and units."} Reference result: ${f(trial.expected)} ${trial.unit}.`,
              );
            }}
          >
            Check matrix transfer
          </button>
          <button
            onClick={() => {
              setSeed(seed + 1);
              setSubmitted(false);
              setAnswer("");
              setFeedback("");
            }}
          >
            New matrix transfer case
          </button>
          <h3>Explain what changes and what is invariant</h3>
          <textarea
            aria-label="Matrix explanation"
            maxLength={20000}
            rows={5}
            value={book.notes[lab] || ""}
            onChange={(e) =>
              setBook({
                ...book,
                notes: { ...book.notes, [lab]: e.target.value },
              })
            }
          />
          <h3>Implement and check it independently</h3>
          <p>
            Include a known example, an invariant that should hold, and a
            counterexample showing a limitation. This draft is saved, ungraded
            and not executed.
          </p>
          <textarea
            aria-label="Matrix Python draft"
            className="workshop-code"
            maxLength={16000}
            rows={7}
            value={book.drafts[lab] || ""}
            onChange={(e) =>
              setBook({
                ...book,
                drafts: { ...book.drafts, [lab]: e.target.value },
              })
            }
          />
          <h3>Recorded evidence</h3>
          <ul>
            {["prediction", "diagnosis", "transfer"].map((kind) => (
              <li key={kind}>
                {kind}:{" "}
                {attempts.some((a) => a.kind === kind && a.passed)
                  ? "numerically verified"
                  : "pending"}
              </li>
            ))}
            <li>
              Explanation:{" "}
              {book.notes[lab]?.trim() ? "saved, ungraded" : "pending"}
            </li>
            <li>
              Implementation:{" "}
              {book.drafts[lab]?.trim() ? "draft saved, ungraded" : "pending"}
            </li>
            <li>
              Delayed retention is not established by a same-session pass.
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
                  Submitted {a.answer}; expected {a.expected}. {a.misconception}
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
