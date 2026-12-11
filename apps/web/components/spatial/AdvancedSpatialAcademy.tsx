"use client";
import dynamic from "next/dynamic";
import SceneTutor, { ExperimentGuide } from "../SceneTutor";
import { experimentGuidance } from "../../lib/experiment-guides";
import { useEffect, useState } from "react";
import {
  advancedIds,
  initialAdvanced,
  evaluateAdvanced,
  sampleAdvanced,
  advancedChallenge,
  advancedStorageKey,
  loadAdvancedNotebook,
  emptyAdvancedNotebook,
  type AdvancedLab,
  type AdvancedState,
  type AdvancedAttempt,
  type AdvancedNotebook,
} from "../../lib/advanced-spatial";
import { advancedLessons } from "../../lib/advanced-spatial-lessons";
import {
  normalizeQuaternion,
  quaternionNorm,
  quaternionMatrix,
  matrixEulerZYX,
  type Quat,
} from "../../lib/rotations";
import { matrixResidual } from "../../lib/transforms";
import { norm3, sub3, dot3, type Vec3 } from "../../lib/spatial";
import type { SpatialView } from "./SpatialScene";
import SpatialParameter from "./SpatialParameter";
import { useLabTimeline } from "./useLabTimeline";
import MatrixDisplay from "./MatrixDisplay";
import BasisDiagram from "./BasisDiagram";
import HomogeneousRowScene from "./HomogeneousRowScene";
import { RelevancePanel, WorkedPanel, InsightPanel } from "./TeachingPanels";
import LabBoundary from "../LabBoundary";
import CollapsibleControls from "../CollapsibleControls";
const Scene = dynamic(() => import("./AdvancedScene"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading">Loading spatial experiment…</div>
  ),
});
type Stage =
  "Why & analogy" | "Experiment" | "Worked derivation" | "Mastery evidence";
type Group =
  | "angles"
  | "translation"
  | "point"
  | "end"
  | "frame2-position"
  | "frame2-angles"
  | "robot";
const completionProgress = (lab: AdvancedLab) =>
  lab === "euler-order" || lab === "homogeneous-transform" ? 1 : 0;
function workedCase(lab: AdvancedLab) {
  const s = initialAdvanced();
  let u = completionProgress(lab);
  if (lab === "euler-order") {
    s.angles = [Math.PI / 2, Math.PI / 2, 0];
    s.point = [0, 1, 0];
  } else if (lab === "gimbal-lock") s.angles = [0, Math.PI / 2, 0];
  else if (lab === "quaternion") {
    s.source = "quaternion";
    s.q = [0, 0, Math.SQRT1_2, Math.SQRT1_2];
    s.point = [1, 0, 0];
  } else if (lab === "slerp") u = 0.25;
  else if (lab === "homogeneous-coordinates") s.point = [0, 1, 0];
  else if (lab === "homogeneous-transform") {
    s.angles = [0, 0, Math.PI / 2];
    s.point = [1, 0, 0];
  } else if (lab === "homogeneous-row") s.angles[2] = Math.PI / 2;
  else s.angles[2] = Math.PI / 2;
  return { state: s, progress: u };
}
export default function AdvancedSpatialAcademy() {
  const [lab, setLab] = useState<AdvancedLab>("euler-order"),
    [base, setBase] = useState(initialAdvanced),
    [stage, setStage] = useState<Stage>("Why & analogy"),
    [group, setGroup] = useState<Group>("angles"),
    [expanded, setExpanded] = useState(true);
  const [view, setView] = useState<SpatialView>({
      camera: "Isometric",
      projection: "perspective",
      axes: true,
      vectors: true,
      geometry: true,
      original: true,
    }),
    [precision, setPrecision] = useState(3),
    [block, setBlock] = useState<"rotation" | "translation" | "row">(
      "rotation",
    ),
    [showMath, setShowMath] = useState(true),
    [pairedError, setPairedError] = useState<number | null>(null);
  const timeline = useLabTimeline(),
    state = sampleAdvanced(lab, base, timeline.time),
    m = evaluateAdvanced(lab, state, timeline.time),
    lesson = advancedLessons[lab];
  const [book, setBook] = useState<AdvancedNotebook>(emptyAdvancedNotebook),
    [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState(""),
    [prediction, setPrediction] = useState(""),
    [answer, setAnswer] = useState(""),
    [seed, setSeed] = useState(1),
    [submitted, setSubmitted] = useState(false),
    [feedback, setFeedback] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("lab");
    if (advancedIds.includes(id as AdvancedLab)) {
      setLab(id as AdvancedLab);
      setGroup(
        id === "homogeneous-row" || id === "composition"
          ? "translation"
          : "angles",
      );
      timeline.scrub(completionProgress(id as AdvancedLab));
    }
    try {
      setBook(loadAdvancedNotebook(localStorage.getItem(advancedStorageKey)));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(advancedStorageKey, JSON.stringify(book));
        setStorageError("");
      } catch {
        setStorageError(
          "Browser storage unavailable. Export your evidence before leaving.",
        );
      }
  }, [book, ready]);
  const f = (x: number) =>
      Math.abs(x) < 1e-10 ? (0).toFixed(precision) : x.toFixed(precision),
    v = (x: number[]) => `[${x.map(f).join(", ")}]`,
    deg = (x: number) => (x * 180) / Math.PI;
  function load(s: AdvancedState, u = completionProgress(lab)) {
    timeline.scrub(u);
    setBase(structuredClone(s));
    setPairedError(null);
  }
  function edit(update: Partial<AdvancedState>) {
    load({ ...state, ...update });
  }
  function choose(id: AdvancedLab) {
    setLab(id);
    load(initialAdvanced(), completionProgress(id));
    setStage("Why & analogy");
    setGroup(
      id === "homogeneous-row" || id === "composition"
        ? "translation"
        : "angles",
    );
    setFeedback("");
    setPrediction("");
    setAnswer("");
    setSubmitted(false);
    history.replaceState(null, "", `/?view=spatial&lab=${id}`);
  }
  type Param = {
    name: string;
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    change: (x: number) => void;
  };
  function vectorParams(
    field:
      | "angles"
      | "angles2"
      | "translation"
      | "translation2"
      | "point"
      | "q"
      | "end"
      | "axis"
      | "lengths",
    names: string[],
    labels: string[],
    min: number,
    max: number,
    step = 0.01,
  ): Param[] {
    return state[field].map((value, i) => ({
      name: names[i],
      label: labels[i],
      value: field === "angles" || field === "angles2" ? deg(value) : value,
      min,
      max,
      step,
      change: (x: number) => {
        const values = state[field].map((a, k) =>
          k === i
            ? field === "angles" || field === "angles2"
              ? (x * Math.PI) / 180
              : x
            : a,
        );
        edit({ [field]: values } as Partial<AdvancedState>);
      },
    }));
  }
  const angleParams = (field: "angles" | "angles2" = "angles") =>
    vectorParams(
      field,
      field === "angles"
        ? ["roll", "pitch", "yaw"]
        : ["child-roll", "child-pitch", "child-yaw"],
      ["Roll (°)", "Pitch (°)", "Yaw (°)"],
      -180,
      180,
      1,
    );
  const positionParams = (
    field: "translation" | "translation2" = "translation",
  ) =>
    vectorParams(
      field,
      field === "translation"
        ? ["origin-x", "origin-y", "origin-z"]
        : ["child-x", "child-y", "child-z"],
      ["X (m)", "Y (m)", "Z (m)"],
      -2,
      2,
      0.01,
    );
  const pointParams = () =>
    vectorParams(
      "point",
      ["point-x", "point-y", "point-z"],
      ["Input X", "Input Y", "Input Z"],
      -2,
      2,
      0.01,
    );
  let params: Param[] = [];
  if (lab === "quaternion" || lab === "slerp") {
    if (group === "end")
      params = vectorParams(
        "end",
        ["end-x", "end-y", "end-z", "end-w"],
        ["End x", "End y", "End z", "End w"],
        -2,
        2,
        0.01,
      );
    else if (state.source === "quaternion")
      params = vectorParams(
        "q",
        ["q-x", "q-y", "q-z", "q-w"],
        ["q x", "q y", "q z", "q w"],
        -2,
        2,
        0.01,
      );
    else if (state.source === "axis-angle") {
      params = vectorParams(
        "axis",
        ["axis-x", "axis-y", "axis-z"],
        ["Axis X", "Axis Y", "Axis Z"],
        -1,
        1,
        0.01,
      );
      params.push({
        name: "axis-angle",
        label: "Angle (°)",
        value: deg(state.angle),
        min: -180,
        max: 180,
        step: 1,
        change: (x) => edit({ angle: (x * Math.PI) / 180 }),
      });
    } else params = angleParams();
  } else if (lab === "composition") {
    if (state.robot)
      params = [
        ...vectorParams(
          "lengths",
          ["link-1", "link-2"],
          ["L1 (m)", "L2 (m)"],
          0.2,
          2.5,
          0.01,
        ),
        angleParams()[2],
        angleParams("angles2")[2],
      ];
    else
      params =
        group === "translation"
          ? positionParams()
          : group === "frame2-position"
            ? positionParams("translation2")
            : group === "frame2-angles"
              ? angleParams("angles2")
              : group === "point"
                ? pointParams()
                : angleParams();
  } else if (lab === "homogeneous-row") {
    const child = group === "frame2-position";
    params = [
      (child ? angleParams("angles2") : angleParams())[2],
      ...(child ? positionParams("translation2") : positionParams()).slice(
        0,
        2,
      ),
    ];
    if (group === "point") params = pointParams().slice(0, 2);
  } else
    params =
      group === "translation"
        ? positionParams()
        : group === "point"
          ? pointParams()
          : angleParams();
  if (lab === "gimbal-lock")
    params = params.map((p) =>
      p.name === "pitch" ? { ...p, min: -90, max: 90 } : p,
    );
  const groups: Group[] =
    lab === "composition"
      ? ["angles", "translation", "frame2-position", "frame2-angles", "point"]
      : lab === "homogeneous-row"
        ? ["translation", "frame2-position", "point"]
        : ["homogeneous-coordinates", "homogeneous-transform"].includes(lab)
          ? ["angles", "translation", "point"]
          : ["quaternion", "slerp"].includes(lab)
            ? ["angles", "end"]
            : ["angles"];
  const groupLabel: Record<Group, string> = {
    angles: ["quaternion", "slerp"].includes(lab)
      ? "Start orientation"
      : "Angles",
    translation:
      lab === "homogeneous-row" ? "First transform" : "Origin / frame 1",
    point: "Input point / direction",
    end: "Target quaternion",
    "frame2-position":
      lab === "homogeneous-row" ? "Second transform" : "Frame 2 translation",
    "frame2-angles": "Frame 2 angles",
    robot: "Robot",
  };
  function normalize() {
    const field = group === "end" ? "end" : "q";
    try {
      edit({
        [field]: normalizeQuaternion(state[field]),
        ...(field === "q" ? { source: "quaternion" } : {}),
      });
      setFeedback("Quaternion explicitly normalized.");
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : "Invalid quaternion");
    }
  }
  function record(
    kind: AdvancedAttempt["kind"],
    value: number,
    expected: number,
    snapshot: AdvancedState,
    progress: number,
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
          progress,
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
    a.download = "advanced-spatial-evidence.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const predictionCase = advancedChallenge(lab, 0),
    trial = advancedChallenge(lab, seed),
    attempts = book.attempts.filter((a) => a.lab === lab),
    quaternionLab = lab === "quaternion" || lab === "slerp",
    homogeneousLab =
      lab === "homogeneous-coordinates" || lab === "homogeneous-transform";
  const hud =
    lab === "gimbal-lock"
      ? `Euler-rate rank ${m.gimbal.rank} · body remains a valid rotation`
      : lab === "composition"
        ? `Frame 2 origin (m): ${v(m.combinedP)}`
        : lab === "homogeneous-row"
          ? `Output ${m.row.single.length}×1 · ${m.row.canChain ? "direct chain valid" : "direct chain blocked"}`
          : m.error
            ? m.error
            : quaternionLab
              ? `Orientation travel: ${f(deg(m.angleTravelled || 0))}°`
              : m.point
                ? `Mapped ${state.w ? "point" : "direction"}: ${v(m.point)}`
                : "No active orientation";
  return (
    <section className="spatial-academy advanced-academy">
      <header>
        <span className="eyebrow">SPATIAL LABORATORIES 13–20</span>
        <h1>Orientation, representation and frame chains</h1>
        <p>
          Separate physical geometry from the coordinates used to describe it.
          Inspect the actual axes, matrix products and dimensions.
        </p>
        <button onClick={download}>Export advanced spatial evidence</button>
      </header>
      <nav
        className="spatial-selector"
        aria-label="Advanced spatial laboratory collection"
      >
        {advancedIds.map((id) => (
          <button
            key={id}
            className={lab === id ? "active" : ""}
            onClick={() => choose(id)}
          >
            {advancedLessons[id].number}. {advancedLessons[id].title}
          </button>
        ))}
      </nav>
      <h2>{lesson.title}</h2>
      <p>
        <a href={`/?lesson=${lesson.course}`}>Related course reading</a>
      </p>
      <nav
        className="spatial-tabs"
        aria-label="Advanced spatial learning stages"
      >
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
        <RelevancePanel
          lesson={lesson}
          onExperiment={() => setStage("Experiment")}
        />
      )}
      {stage === "Experiment" && (
        <>
          <ExperimentGuide
            guidance={experimentGuidance(lab)}
            onSetup={() => {
              const c = workedCase(lab);
              load(c.state, c.progress);
            }}
          />
          <div className="spatial-intent">
            <span className="adept-letter">D · Diagram and intervention</span>
            <p>{lesson.plain}</p>
            {(lab === "euler-order" || lab === "homogeneous-transform") && (
              <p>
                Controls specify the completed target. The timeline displays its
                actual intermediate stages; editing a target shows the completed
                result immediately.
              </p>
            )}
          </div>
          <div className="spatial-experiment-grid">
            <article>
              <div
                className="spatial-interaction"
                data-controls-collapsed={!expanded}
                data-testid="advanced-interaction"
              >
                <div
                  className="spatial-canvas"
                  role="img"
                  aria-label={`${lesson.title}: mathematical visualization`}
                >
                  {lab === "homogeneous-row" ? (
                    <HomogeneousRowScene state={state} view={view} />
                  ) : (
                    <LabBoundary>
                      <Scene
                        lab={lab}
                        state={state}
                        progress={timeline.time}
                        view={view}
                      />
                    </LabBoundary>
                  )}
                  <div className="spatial-hud" data-testid="advanced-hud">
                    <span>{hud}</span>
                    {quaternionLab && (
                      <strong>
                        xyzw · start norm {f(m.rawNorm)} · target norm{" "}
                        {f(m.endNorm)}
                      </strong>
                    )}
                  </div>
                </div>
                <div
                  className="spatial-controls"
                  data-testid="advanced-controls"
                >
                  <CollapsibleControls
                    kind={lab === "homogeneous-row" ? "diagram" : "3D"}
                    expanded={expanded}
                    onToggle={() => setExpanded((x) => !x)}
                  >
                    <div className="advanced-input-choice">
                      {groups.length > 1 &&
                        !(lab === "composition" && state.robot) && (
                          <label>
                            Inputs
                            <select
                              aria-label="Advanced variable group"
                              value={group}
                              onChange={(e) =>
                                setGroup(e.target.value as Group)
                              }
                            >
                              {groups.map((x) => (
                                <option key={x} value={x}>
                                  {groupLabel[x]}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                      {quaternionLab && group !== "end" && (
                        <label>
                          Representation
                          <select
                            aria-label="Orientation input representation"
                            value={state.source}
                            onChange={(e) => {
                              const source = e.target
                                .value as AdvancedState["source"];
                              if (m.quaternion && m.rotation) {
                                const converted = matrixEulerZYX(m.rotation);
                                load(
                                  {
                                    ...state,
                                    source,
                                    q: m.quaternion,
                                    angles: converted.angles,
                                    axis: m.axisAngle!.axis,
                                    angle: m.axisAngle!.angle,
                                  },
                                  0,
                                );
                              } else edit({ source });
                            }}
                          >
                            <option value="euler">Euler angles</option>
                            <option value="axis-angle">Axis–angle</option>
                            <option value="quaternion">Quaternion xyzw</option>
                          </select>
                        </label>
                      )}
                    </div>
                    <div
                      className={`spatial-control-grid ${params.length === 4 ? "advanced-four-parameters" : ""}`}
                    >
                      {params.map((p) => (
                        <SpatialParameter
                          key={p.name}
                          label={p.label}
                          inputLabel={`Advanced ${p.name} exact`}
                          sliderLabel={`Advanced ${p.name}`}
                          value={p.value}
                          min={p.min}
                          max={p.max}
                          step={p.step}
                          onChange={p.change}
                        />
                      ))}
                    </div>
                    {lab === "euler-order" && (
                      <div className="advanced-input-choice">
                        <label>
                          Order
                          <select
                            aria-label="Euler application order"
                            value={state.order}
                            onChange={(e) =>
                              edit({
                                order: e.target.value as AdvancedState["order"],
                              })
                            }
                          >
                            {["XYZ", "XZY", "YXZ", "YZX", "ZXY", "ZYX"].map(
                              (x) => (
                                <option key={x}>{x}</option>
                              ),
                            )}
                          </select>
                        </label>
                        <label>
                          Axes
                          <select
                            aria-label="Euler convention"
                            value={state.convention}
                            onChange={(e) =>
                              edit({
                                convention: e.target
                                  .value as AdvancedState["convention"],
                              })
                            }
                          >
                            <option value="extrinsic">Fixed / extrinsic</option>
                            <option value="intrinsic">
                              Moving / intrinsic
                            </option>
                          </select>
                        </label>
                      </div>
                    )}
                    {lab === "gimbal-lock" && (
                      <button
                        className="advanced-local-action"
                        onClick={() => {
                          const next = {
                            ...state,
                            angles: [
                              Math.atan2(
                                Math.sin(state.angles[0] + Math.PI / 18),
                                Math.cos(state.angles[0] + Math.PI / 18),
                              ),
                              state.angles[1],
                              Math.atan2(
                                Math.sin(state.angles[2] + Math.PI / 18),
                                Math.cos(state.angles[2] + Math.PI / 18),
                              ),
                            ] as Vec3,
                          };
                          const after = evaluateAdvanced(
                            lab,
                            next,
                            0,
                          ).rotation!;
                          const difference = matrixResidual(m.rotation!, after);
                          load(next, 0);
                          setPairedError(difference);
                        }}
                      >
                        Yaw +10° and roll +10°
                      </button>
                    )}
                    {quaternionLab &&
                      (group === "end" || state.source === "quaternion") && (
                        <button
                          className="advanced-local-action"
                          onClick={normalize}
                        >
                          Normalize {group === "end" ? "target" : "start"}{" "}
                          quaternion
                        </button>
                      )}
                    {homogeneousLab && (
                      <label className="advanced-small-choice">
                        Geometric role
                        <select
                          aria-label="Homogeneous role"
                          value={state.w}
                          onChange={(e) =>
                            edit({ w: Number(e.target.value) as 0 | 1 })
                          }
                        >
                          <option value="1">Point · w=1</option>
                          <option value="0">Direction · w=0</option>
                        </select>
                      </label>
                    )}
                    {lab === "homogeneous-row" && (
                      <label className="advanced-small-choice">
                        <input
                          aria-label="Preserve homogeneous row"
                          type="checkbox"
                          checked={state.bottomRow}
                          onChange={(e) =>
                            edit({ bottomRow: e.target.checked })
                          }
                        />
                        Preserve bottom row
                      </label>
                    )}
                    {lab === "composition" && (
                      <label className="advanced-small-choice">
                        <input
                          aria-label="Fixed-link 2R chain"
                          type="checkbox"
                          checked={state.robot}
                          onChange={(e) => edit({ robot: e.target.checked })}
                        />
                        Fixed-link planar 2R robot
                      </label>
                    )}
                    <div className="spatial-transport">
                      <button
                        aria-label={
                          timeline.playing
                            ? "Pause advanced animation"
                            : "Play advanced animation"
                        }
                        onClick={timeline.toggle}
                      >
                        {timeline.playing ? "Pause" : "Play"}
                      </button>
                      <button
                        aria-label="Step advanced backward"
                        onClick={() => timeline.scrub(timeline.time - 0.05)}
                      >
                        − Step
                      </button>
                      <button
                        aria-label="Step advanced forward"
                        onClick={() => timeline.scrub(timeline.time + 0.05)}
                      >
                        + Step
                      </button>
                      <button onClick={() => load(initialAdvanced())}>
                        Reset advanced lab
                      </button>
                    </div>
                    <label className="spatial-time">
                      u={timeline.time.toFixed(3)} ·{" "}
                      {(timeline.time * 8).toFixed(2)} / 8 s
                      <input
                        aria-label="Advanced timeline"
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
                {lesson.animation} Axes X red, Y green, Z blue. Grey is
                original/comparison geometry; teal is the active transformed
                body. Labels and numerical values distinguish roles.
              </p>
              <details>
                <summary>Worked presets, camera and overlays</summary>
                <button
                  onClick={() => {
                    const p = workedCase(lab);
                    load(p.state, p.progress);
                  }}
                >
                  Load advanced worked preset
                </button>
                {lab === "gimbal-lock" &&
                  [-90, -89, 0, 89, 90].map((x) => (
                    <button
                      key={x}
                      onClick={() =>
                        edit({
                          angles: [
                            state.angles[0],
                            (x * Math.PI) / 180,
                            state.angles[2],
                          ],
                        })
                      }
                    >
                      Pitch {x}°
                    </button>
                  ))}
                {quaternionLab && (
                  <>
                    <button
                      disabled={!m.quaternion}
                      onClick={() => {
                        if (m.quaternion)
                          load(
                            {
                              ...state,
                              source: "quaternion",
                              q: m.quaternion.map((x) => -x) as Quat,
                            },
                            0,
                          );
                      }}
                    >
                      Negate current quaternion
                    </button>
                    <button
                      onClick={() =>
                        load(
                          { ...state, end: state.end.map((x) => -x) as Quat },
                          timeline.time,
                        )
                      }
                    >
                      Negate target quaternion
                    </button>
                    {[0, 0.25, 0.5, 0.75, 1].map((x) => (
                      <button key={x} onClick={() => timeline.scrub(x)}>
                        u={x}
                      </button>
                    ))}
                  </>
                )}
                {lab === "euler-order" &&
                  [0, 1 / 3, 2 / 3, 1].map((x, i) => (
                    <button key={i} onClick={() => timeline.scrub(x)}>
                      After step {i}
                    </button>
                  ))}
                {lab !== "homogeneous-row" && (
                  <>
                    <label>
                      Camera
                      <select
                        aria-label="Advanced camera view"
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
                        aria-label="Advanced projection"
                        value={view.projection}
                        onChange={(e) =>
                          setView({
                            ...view,
                            projection: e.target
                              .value as SpatialView["projection"],
                          })
                        }
                      >
                        <option value="perspective">Perspective</option>
                        <option value="orthographic">Orthographic</option>
                      </select>
                    </label>
                  </>
                )}
                <label>
                  Playback speed
                  <select
                    aria-label="Advanced playback speed"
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
                    aria-label="Advanced precision"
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
                        aria-label={`Show advanced ${key}`}
                        type="checkbox"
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
                  Live mathematics
                </label>
              </details>
            </article>
            <article>
              <h3>Inspect the actual mathematical state</h3>
              {m.error && (
                <p role="alert">
                  {m.error} No active orientation is applied. The grey original
                  remains a reference.
                </p>
              )}
              {lab === "euler-order" && (
                <>
                  <p>
                    Application order: {state.order.split("").join(" → ")} ·{" "}
                    {state.convention === "extrinsic"
                      ? "fixed world axes"
                      : "moving body axes"}
                    .
                  </p>
                  <p data-testid="euler-used-angles">
                    Current partial X/Y/Z angles (rad): {v(m.sequence.used)}.
                  </p>
                  {showMath && (
                    <>
                      <MatrixDisplay
                        matrix={m.rotation!}
                        label="Current Euler rotation"
                        precision={precision}
                      />
                      <details>
                        <summary>
                          Intermediate frames and completed-step matrices
                        </summary>
                        {m.planned.stages.map((r, i) => (
                          <div className="advanced-stage-frame" key={i}>
                            <h4>After step {i}</h4>
                            <BasisDiagram
                              matrix={r}
                              label={`Projected basis after step ${i}`}
                            />
                            <MatrixDisplay
                              matrix={r}
                              label={`Completed stage ${i}`}
                              precision={precision}
                            />
                          </div>
                        ))}
                      </details>
                    </>
                  )}
                </>
              )}
              {lab === "gimbal-lock" && (
                <>
                  <dl className="spatial-readouts">
                    <dt>Euler angular-rate map rank</dt>
                    <dd data-testid="gimbal-rank">{m.gimbal.rank}</dd>
                    <dt>Yaw / roll axis dot product</dt>
                    <dd data-testid="gimbal-alignment">
                      {f(dot3(m.gimbal.outer, m.gimbal.inner))}
                    </dd>
                    <dt>Body rotation determinant</dt>
                    <dd>{f(m.det!)}</dd>
                    <dt>Physical orientation degrees of freedom</dt>
                    <dd>3 · the Euler rate coordinates are singular at ±90°</dd>
                    {pairedError !== null && (
                      <>
                        <dt>Last paired-step orientation difference</dt>
                        <dd data-testid="gimbal-paired-error">
                          {pairedError.toExponential(2)}
                        </dd>
                      </>
                    )}
                  </dl>
                  {showMath && (
                    <MatrixDisplay
                      matrix={m.gimbal.rateMatrix}
                      label="Euler angular-rate axes: yaw, pitch, roll"
                      precision={precision}
                    />
                  )}
                  <p>
                    Each ring is genuinely 3D. At pitch +90°, yaw and roll axes
                    are anti-parallel; at −90° they point the same way. Both
                    cases lose one independent Euler-rate direction.
                  </p>
                </>
              )}
              {quaternionLab && (
                <>
                  <dl className="spatial-readouts">
                    <dt>Raw start / target norms</dt>
                    <dd data-testid="quaternion-raw-norm">
                      {f(m.rawNorm)} / {f(m.endNorm)}
                    </dd>
                    <dt>Actual xyzw quaternion</dt>
                    <dd data-testid="actual-quaternion">
                      {m.quaternion
                        ? v(m.quaternion)
                        : "Unavailable until valid normalization"}
                    </dd>
                    <dt>Axis-angle</dt>
                    <dd>
                      {m.axisAngle
                        ? `${v(m.axisAngle.axis)} · ${f(m.axisAngle.angle)} rad (${f(deg(m.axisAngle.angle))}°)${m.axisAngle.axisUnique ? "" : " · identity axis is not unique"}`
                        : "Unavailable"}
                    </dd>
                    <dt>Equivalent ZYX Euler angles (rad)</dt>
                    <dd>
                      {m.rotation
                        ? v(matrixEulerZYX(m.rotation).angles)
                        : "Unavailable"}
                      {m.rotation && matrixEulerZYX(m.rotation).singular
                        ? " · nonunique at gimbal lock"
                        : ""}
                    </dd>
                    <dt>q versus −q matrix difference</dt>
                    <dd data-testid="quaternion-sign-error">
                      {m.signEquivalence === null
                        ? "Unavailable"
                        : m.signEquivalence.toExponential(2)}
                    </dd>
                    <dt>SLERP travelled angle</dt>
                    <dd data-testid="slerp-travel">
                      {m.angleTravelled === null
                        ? "Unavailable"
                        : f(deg(m.angleTravelled)) + "°"}
                    </dd>
                    <dt>NLERP travelled angle</dt>
                    <dd data-testid="nlerp-travel">
                      {m.nlerpTravelled === null
                        ? "Unavailable"
                        : f(deg(m.nlerpTravelled)) + "°"}
                    </dd>
                    <dt>SLERP / NLERP local rates (rad per unit u)</dt>
                    <dd data-testid="interpolation-rates">
                      {m.rates
                        ? `${f(m.rates.slerp)} / ${f(m.rates.nlerp)}`
                        : "Unavailable"}
                    </dd>
                    <dt>Shortest-path sign correction</dt>
                    <dd>
                      {m.rates?.flipped
                        ? "Target sign corrected to shorter hemisphere"
                        : "No sign correction needed"}
                    </dd>
                  </dl>
                  {showMath && m.rotation && (
                    <MatrixDisplay
                      matrix={m.rotation}
                      label="Actual quaternion rotation matrix"
                      precision={precision}
                    />
                  )}
                  {!m.error && m.startQuaternion && (
                    <div className="advanced-endpoint-frames">
                      <figure>
                        <BasisDiagram
                          matrix={quaternionMatrix(m.startQuaternion)}
                          label="Starting orientation basis"
                        />
                        <figcaption>Start orientation</figcaption>
                      </figure>
                      <figure>
                        <BasisDiagram
                          matrix={quaternionMatrix(state.end)}
                          label="Target orientation basis"
                        />
                        <figcaption>Target orientation</figcaption>
                      </figure>
                    </div>
                  )}
                  <p>
                    The dark wireframe in the SLERP lab shows NLERP at the same
                    u. Rates are per normalized parameter; divide by 8 for rad/s
                    under uniform 8-second playback at 1×.
                  </p>
                </>
              )}
              {homogeneousLab && m.point && (
                <>
                  <dl className="spatial-readouts">
                    <dt>Input triple and role</dt>
                    <dd>
                      {v(state.point)} · w={state.w}
                    </dd>
                    <dt>Actual homogeneous output</dt>
                    <dd data-testid="homogeneous-output">
                      {v([...m.point, state.w])}
                    </dd>
                    <dt>Actual translation (m)</dt>
                    <dd>{v(m.translation)}</dd>
                  </dl>
                  {lab === "homogeneous-transform" && (
                    <label>
                      Highlight block
                      <select
                        aria-label="Homogeneous matrix block"
                        value={block}
                        onChange={(e) =>
                          setBlock(e.target.value as typeof block)
                        }
                      >
                        <option value="rotation">Rotation · 3×3</option>
                        <option value="translation">Translation · 3×1</option>
                        <option value="row">Homogeneous row · 1×4</option>
                      </select>
                    </label>
                  )}
                  {showMath && (
                    <>
                      <MatrixDisplay
                        matrix={m.matrix}
                        label="Actual homogeneous transform"
                        precision={precision}
                        selectedBlock={
                          lab === "homogeneous-transform" ? block : undefined
                        }
                      />
                      <p className="spatial-formula">
                        Output = [R p + t w, w]ᵀ = {v([...m.point, state.w])}.
                      </p>
                    </>
                  )}
                  <p>
                    The fourth entry is preserved bookkeeping, not a physical
                    spatial axis. A direction arrow is anchored at zero only to
                    compare directions.
                  </p>
                </>
              )}
              {lab === "homogeneous-row" && (
                <>
                  <p data-testid="row-output">
                    One-map output: {v(m.row.single.map((row) => row[0]))} ·{" "}
                    {m.row.single.length}×1.
                  </p>
                  <p
                    role="status"
                    aria-label="Matrix compatibility"
                    data-testid="row-compatibility"
                  >
                    {m.row.canChain
                      ? "Direct chain valid: 3×3 times 3×3."
                      : "Direct chain blocked: 2×3 times 2×3 has incompatible inner dimensions 3 and 2."}
                  </p>
                  {showMath && (
                    <>
                      <MatrixDisplay
                        matrix={m.row.first}
                        label="Frame 1 to world"
                        precision={precision}
                      />
                      <MatrixDisplay
                        matrix={m.row.second}
                        label="Frame 2 to frame 1"
                        precision={precision}
                      />
                      {m.row.chain && (
                        <MatrixDisplay
                          matrix={m.row.chain}
                          label="Combined planar transform"
                          precision={precision}
                        />
                      )}
                    </>
                  )}
                  {m.row.chainedPoint && (
                    <p>
                      Chained point:{" "}
                      {v(m.row.chainedPoint.map((row) => row[0]))}.
                    </p>
                  )}
                  <p>
                    Removing the row keeps the one-map 2D geometry unchanged.
                    You can re-append 1 manually; the homogeneous row makes that
                    step automatic and ordinary matrix composition closed.
                  </p>
                </>
              )}
              {lab === "composition" && (
                <>
                  <dl className="spatial-readouts">
                    <dt>Frame 1 world origin (m)</dt>
                    <dd>{v(m.p1)}</dd>
                    <dt>Frame 2 origin expressed in frame 1 (m)</dt>
                    <dd>{v(m.p12)}</dd>
                    <dt>Actual frame 2 world origin (m)</dt>
                    <dd data-testid="composition-origin">{v(m.combinedP)}</dd>
                    <dt>
                      Naively added translations (incorrect when frames differ)
                    </dt>
                    <dd data-testid="naive-translations">
                      {v(m.naiveTranslation)}
                    </dd>
                    <dt>Frame-2 point mapped to world (m)</dt>
                    <dd>{v(m.compositionPoint)}</dd>
                    {state.robot && (
                      <>
                        <dt>Measured link lengths (m)</dt>
                        <dd data-testid="composition-link-lengths">
                          {f(norm3(m.p1))}, {f(norm3(sub3(m.combinedP, m.p1)))}
                        </dd>
                      </>
                    )}
                  </dl>
                  {showMath && (
                    <>
                      <MatrixDisplay
                        matrix={m.t01}
                        label="T01"
                        precision={precision}
                      />
                      <MatrixDisplay
                        matrix={m.t12}
                        label="T12"
                        precision={precision}
                      />
                      <MatrixDisplay
                        matrix={m.t02}
                        label="T02 = T01 T12"
                        precision={precision}
                      />
                      <p className="spatial-formula">
                        p02 = p01 + R01 p12 = {v(m.combinedP)} m.
                      </p>
                    </>
                  )}
                  <p>
                    {state.robot
                      ? "Positive link lengths stay fixed when either planar joint angle changes."
                      : "Free-frame segments connect origins; changing translation parameters is not claimed to preserve link lengths. Robot mode separately enforces rigid links."}
                  </p>
                </>
              )}
              <aside className="spatial-coach">
                <h3>Targeted experiment</h3>
                <p>{lesson.repair}</p>
                <button
                  onClick={() => {
                    const p = workedCase(lab);
                    load(p.state, p.progress);
                  }}
                >
                  Demonstrate the distinction
                </button>
                <small>
                  Local guidance based on the evaluated state, not a connected
                  AI model.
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
              rotation: m.rotation,
              matrix: m.matrix,
              point: m.point,
              quaternion: m.quaternion,
              gimbalRank: m.gimbal.rank,
              compositionOrigin: m.combinedP,
              rowOutput: m.row.single,
              error: m.error,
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
          onSetup={() => {
            const c = workedCase(lab);
            load(c.state, c.progress);
          }}
        />
      )}
      {stage === "Worked derivation" && (
        <WorkedPanel
          lesson={lesson}
          onLoad={() => {
            const p = workedCase(lab);
            load(p.state, p.progress);
            setStage("Experiment");
          }}
        >
          <p>
            Current timeline u={f(timeline.time)}. The worked case above is
            fixed; loading it applies exactly the stated parameters before you
            vary them.
          </p>
        </WorkedPanel>
      )}
      <InsightPanel lesson={lesson} />
      {stage === "Mastery evidence" && (
        <article>
          <span className="adept-letter">M · Independent reconstruction</span>
          <p>
            Predict a numerical result, inspect the model, then solve another
            case and explain the distinction. Saved explanation/code drafts are
            ungraded; a same-session answer does not establish retention.
          </p>
          <h3>Predict, manipulate and observe</h3>
          <p>{predictionCase.prompt}</p>
          <input
            aria-label="Advanced prediction"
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
                predictionCase.progress,
              );
              load(predictionCase.state, predictionCase.progress);
              setFeedback(
                `${pass ? "Prediction verified." : "Reconstruct the missing relationship."} Actual: ${f(predictionCase.expected)}. ${lesson.repair}`,
              );
            }}
          >
            Run advanced prediction
          </button>
          <button onClick={() => setStage("Experiment")}>
            Inspect observed experiment
          </button>
          <h3>Transfer to an unfamiliar case</h3>
          <p>{trial.prompt}</p>
          <input
            aria-label="Advanced transfer answer"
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
                trial.progress,
              );
              setSubmitted(true);
              setFeedback(
                `${pass ? "Numerical transfer verified." : "Revisit the order, representation and units."} Reference result: ${f(trial.expected)}.`,
              );
            }}
          >
            Check advanced transfer
          </button>
          <button
            onClick={() => {
              setSeed(seed + 1);
              setSubmitted(false);
              setAnswer("");
              setFeedback("");
            }}
          >
            New advanced transfer case
          </button>
          <h3>Explain and diagnose</h3>
          <p>
            {lesson.misconception}. Explain why it is a mistake, give a
            counterexample, and describe the experiment that would expose it.
          </p>
          <textarea
            aria-label="Advanced explanation"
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
          <h3>Implement and validate</h3>
          <p>
            Write a mathematical implementation with a known case and an
            invariant check. Drafts are saved but not executed.
          </p>
          <textarea
            aria-label="Advanced Python draft"
            className="workshop-code"
            rows={7}
            maxLength={16000}
            value={book.drafts[lab] || ""}
            onChange={(e) =>
              setBook({
                ...book,
                drafts: { ...book.drafts, [lab]: e.target.value },
              })
            }
          />
          <details>
            <summary>Evidence history ({attempts.length})</summary>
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
          <p>
            Explanation:{" "}
            {book.notes[lab]?.trim() ? "saved, ungraded" : "pending"} ·
            implementation:{" "}
            {book.drafts[lab]?.trim() ? "draft saved, ungraded" : "pending"}.
          </p>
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
