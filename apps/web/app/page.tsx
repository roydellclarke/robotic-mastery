"use client";
import { loadCapstone, capstoneKey } from "../lib/jacobian-capstone";
import { loadRetrieval, retrievalKey } from "../lib/spatial-retrieval";
import dynamic from "next/dynamic";
import { loadPortfolio } from "../lib/mastery";
import CollapsibleControls from "../components/CollapsibleControls";
import {
  loadAdvancedNotebook,
  advancedStorageKey,
} from "../lib/advanced-spatial";
import SceneTutor, { ExperimentGuide } from "../components/SceneTutor";
import { experimentGuidance } from "../lib/experiment-guides";
import KnowledgeExplorer from "../components/KnowledgeExplorer";
import { loadKnowledge, knowledgeKey, labLinks } from "../lib/knowledge";
import EngineeringAcademy from "../components/engineering/EngineeringAcademy";
import PlanningAcademy from "../components/planning/PlanningAcademy";
import { loadPlanning, planningKey } from "../lib/planning-evidence";
import CoupledDynamics from "../components/CoupledDynamics";
import { loadDynamics, dynamicsKey } from "../lib/dynamics-evidence";
import LearningTeam from "../components/LearningTeam";
import AdaptivePath from "../components/AdaptivePath";
import PoseIKAcademy from "../components/planning/PoseIKAcademy";
import { loadPoseBook, poseEvidenceKey } from "../lib/pose-evidence";
import {
  loadProjectPortfolio,
  projectPortfolioKey,
} from "../lib/project-portfolio";
import {
  loadEngineeringBook,
  engineeringEvidenceKey,
} from "../lib/engineering-evidence";
import SpatialLaboratories from "../components/spatial/SpatialLaboratories";
import { loadTransformNotebook, transformStorageKey } from "../lib/transforms";
import { loadSpatialNotebook, spatialStorageKey } from "../lib/spatial";
import MasteryWorkshop from "../components/MasteryWorkshop";
import VideoLibrary from "../components/VideoLibrary";
import PracticeProgress from "../components/PracticeProgress";
import StudyLibrary from "../components/StudyLibrary";
import ProjectWorkbook from "../components/ProjectWorkbook";
import CourseLesson from "../components/CourseLesson";
import LabBoundary from "../components/LabBoundary";
import { useEffect, useState } from "react";
import {
  BookOpen,
  Box,
  GraduationCap,
  LayoutDashboard,
  FlaskConical,
  Code2,
  ClipboardCheck,
  ChartNoAxesCombined,
  FolderOpen,
  RotateCcw,
  Settings,
  ChevronRight,
  ChevronDown,
  ArrowUpRight,
  ArrowRight,
  Play,
  Pause,
  Check,
  PanelRightClose,
  Send,
  Target,
  Sparkles,
  Download,
  Menu,
  Compass,
  Maximize2,
  Film,
  Lightbulb,
} from "lucide-react";
import katex from "katex";
import {
  fk,
  framePose,
  radians,
  type FrameState,
  type RobotState,
} from "../lib/math";
import { lessons, phases } from "../lib/curriculum";
const LabScene = dynamic(() => import("../components/LabScene"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading">Initializing 3D laboratory…</div>
  ),
});
const initial = { q1: radians(35), q2: radians(55), l1: 1.5, l2: 1 };
type Evidence = {
  date: string;
  prediction: number;
  actual: number;
  error: number;
  state: RobotState;
  lab?: string;
  frame?: FrameState;
};
function MathText({ tex }: { tex: string }) {
  return (
    <span
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(tex, { throwOnError: false }),
      }}
    />
  );
}
const nav = [
  ["Overview", LayoutDashboard],
  ["Curriculum", BookOpen],
  ["Video library", Film],
  ["Mastery workshop", Target],
  ["Laboratories", FlaskConical],
  ["Spatial laboratories", Compass],
  ["Mechanisms & Jacobians", Box],
  ["Kinematics & planning", Compass],
  ["Six-axis pose IK", Target],
  ["Dynamics & control", Box],
  ["Learning team", Sparkles],
  ["Insights & connections", Lightbulb],
  ["Python exercises", Code2],
  ["Assessments", ClipboardCheck],
  ["My progress", ChartNoAxesCombined],
  ["Projects", FolderOpen],
  ["Knowledge review", RotateCcw],
] as const;
export default function Home() {
  const [videoLessonFilter, setVideoLessonFilter] = useState<
    number | undefined
  >(undefined);
  const [pendingSection, setPendingSection] = useState("");
  const [lessonView, setLessonView] = useState<"materials" | "lab">(
    "materials",
  );
  const [observed, setObserved] = useState(false);
  const [frame, setFrame] = useState<FrameState>({
    roll: radians(20),
    pitch: radians(25),
    yaw: radians(35),
    x: 0.8,
    y: 0.5,
    z: 0.4,
  });
  const [page, setPage] = useState("Laboratories"),
    [state, setState] = useState<RobotState>(initial),
    [mode, setMode] = useState("robot"),
    [frames, setFrames] = useState(true),
    [workspace, setWorkspace] = useState(false),
    [view, setView] = useState("Isometric"),
    [playing, setPlaying] = useState(false),
    [right, setRight] = useState(true),
    [labControlsExpanded, setLabControlsExpanded] = useState(true),
    [tab, setTab] = useState("Equations"),
    [lesson, setLesson] = useState(1),
    [phase, setPhase] = useState(0),
    [prediction, setPrediction] = useState(""),
    [evidence, setEvidence] = useState<Evidence[]>([]),
    [loaded, setLoaded] = useState(false),
    [question, setQuestion] = useState(""),
    [answer, setAnswer] = useState(""),
    [mobile, setMobile] = useState(false),
    [status, setStatus] = useState(""),
    [code, setCode] = useState(
      "import numpy as np\n\n# Implement the two-link forward kinematics\ndef forward_kinematics(q1, q2, l1, l2):\n    x = l1 * np.cos(q1) + l2 * np.cos(q1 + q2)\n    y = l1 * np.sin(q1) + l2 * np.sin(q1 + q2)\n    return x, y",
    );
  const result = mode === "frames" ? framePose(frame) : fk(state),
    active = lessons.find((l) => l.id === lesson)!;
  useEffect(() => {
    try {
      const saved = localStorage.getItem("academy-evidence-v1");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (
          !Array.isArray(parsed) ||
          !parsed.every(
            (e) =>
              e &&
              typeof e.date === "string" &&
              [e.prediction, e.actual, e.error].every(
                (v) => typeof v === "number" && Number.isFinite(v),
              ),
          )
        )
          throw new Error("Invalid evidence");
        setEvidence(parsed);
      }
    } catch {
      setStatus(
        "Saved progress could not be read. New experiments can still be recorded.",
      );
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded && evidence.length > 0)
      try {
        localStorage.setItem("academy-evidence-v1", JSON.stringify(evidence));
      } catch {
        setStatus(
          "Browser storage is unavailable. Export your experiments to keep them.",
        );
      }
  }, [evidence, loaded]);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      if (mode === "frames")
        setFrame((f) => ({
          ...f,
          yaw: f.yaw + 0.008 > Math.PI ? -Math.PI : f.yaw + 0.008,
        }));
      else
        setState((s) => ({
          ...s,
          q1: s.q1 + 0.008 > Math.PI ? -Math.PI : s.q1 + 0.008,
        }));
    }, 40);
    return () => clearInterval(id);
  }, [playing, mode]);
  useEffect(() => {
    if (tab === "Experiment") {
      setObserved(false);
      setPlaying(false);
    }
  }, [tab, state, frame, mode]);
  const hidingResults = tab === "Experiment" && !observed;
  function openLesson(id: number, target: "materials" | "lab" = "materials") {
    setLesson(id);
    setPhase(lessons.find((l) => l.id === id)!.phase);
    const selected = lessons.find((l) => l.id === id)!;
    if (selected.lab) setMode(selected.lab);
    setLessonView(selected.lab && target === "lab" ? "lab" : "materials");
    setPlaying(false);
    setAnswer("");
    setPrediction("");
    setStatus("");
    setTab("Equations");
    setPage("Laboratories");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    if (search.get("view") === "path") {
      setPage("Learning pathway");
      return;
    }
    if (search.get("view") === "pose") {
      setPage("Six-axis pose IK");
      return;
    }
    if (search.get("view") === "team") {
      setPage("Learning team");
      return;
    }
    if (search.get("view") === "dynamics") {
      setPage("Dynamics & control");
      return;
    }
    if (search.get("view") === "planning") {
      setPage("Kinematics & planning");
      return;
    }
    if (search.get("view") === "knowledge") {
      setPage("Insights & connections");
      return;
    }
    if (search.get("view") === "engineering") {
      setPage("Mechanisms & Jacobians");
      return;
    }
    if (search.get("view") === "spatial") {
      setPage("Spatial laboratories");
      return;
    }
    if (search.get("view") === "mastery") {
      setPage("Mastery workshop");
      return;
    }
    if (search.get("view") === "videos") {
      const id = Number(search.get("lesson"));
      setVideoLessonFilter(id >= 1 && id <= 50 ? id : undefined);
      setPage("Video library");
      return;
    }
    const value = search.get("lesson");
    if (value && /^\d+$/.test(value)) {
      const id = Number(value);
      if (id >= 1 && id <= 50) {
        openLesson(id);
        if (location.hash === "#causal-experiment")
          setPendingSection("causal-experiment");
      }
    }
  }, []);
  function openVideos(id?: number) {
    setVideoLessonFilter(id);
    setPage("Video library");
    setPlaying(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function openStudySection(id: number, section: string) {
    openLesson(id);
    setPendingSection(section);
  }
  useEffect(() => {
    if (
      pendingSection &&
      page === "Laboratories" &&
      lessonView === "materials"
    ) {
      document
        .getElementById(pendingSection)
        ?.scrollIntoView({ block: "start" });
      setPendingSection("");
    }
  }, [pendingSection, page, lessonView, lesson]);
  function reset() {
    setFrame({
      roll: radians(20),
      pitch: radians(25),
      yaw: radians(35),
      x: 0.8,
      y: 0.5,
      z: 0.4,
    });
    setState(initial);
    setPlaying(false);
    setPrediction("");
    setView("Isometric");
    setStatus("Laboratory reset.");
  }
  function record() {
    const p = Number(prediction);
    if (prediction.trim() === "" || !Number.isFinite(p)) {
      setStatus("Enter a numerical prediction in metres.");
      return;
    }
    setObserved(true);
    setEvidence((e) => [
      ...e,
      {
        date: new Date().toISOString(),
        prediction: p,
        actual: result.tip[0],
        error: Math.abs(p - result.tip[0]),
        state: { ...state },
        lab: mode,
        frame: mode === "frames" ? { ...frame } : undefined,
      },
    ]);
    setStatus(
      `Observed x = ${result.tip[0].toFixed(3)} m. Prediction error: ${Math.abs(p - result.tip[0]).toFixed(3)} m. Explain the difference before your next attempt.`,
    );
  }
  function exportProgress() {
    const lessonRecords: Record<string, unknown> = {};
    for (const item of lessons) {
      try {
        const saved = localStorage.getItem(`academy-lesson-v1-${item.id}`);
        if (saved) lessonRecords[item.id] = JSON.parse(saved);
      } catch {
        /* Export valid records even when one lesson record is corrupt. */
      }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              version: 3,
              evidence,
              lessons: lessonRecords,
              jacobianCapstone: loadCapstone(localStorage.getItem(capstoneKey)),
              knowledge: loadKnowledge(localStorage.getItem(knowledgeKey)),
              engineering: loadEngineeringBook(
                localStorage.getItem(engineeringEvidenceKey),
              ),
              planning: loadPlanning(localStorage.getItem(planningKey)),
              coupledDynamics: loadDynamics(localStorage.getItem(dynamicsKey)),
              poseIK: loadPoseBook(localStorage.getItem(poseEvidenceKey)),
              projects: loadProjectPortfolio(
                localStorage.getItem(projectPortfolioKey),
              ),
              spatialRetrieval: loadRetrieval(
                localStorage.getItem(retrievalKey),
              ),
              advancedSpatial: loadAdvancedNotebook(
                localStorage.getItem(advancedStorageKey),
              ),
              transforms: loadTransformNotebook(
                localStorage.getItem(transformStorageKey),
              ),
              spatial: loadSpatialNotebook(
                localStorage.getItem(spatialStorageKey),
              ),
              workshop: loadPortfolio(
                localStorage.getItem("academy-mastery-v1"),
              ),
            },
            null,
            2,
          ),
        ],
        {
          type: "application/json",
        },
      ),
    );
    a.download = "robotics-learning-evidence.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function ask() {
    if (!question.trim()) return;
    if (hidingResults) {
      setStatus(
        "Record your prediction before asking the guide for numerical results.",
      );
      return;
    }
    setAnswer(
      mode === "frames"
        ? `The local frame origin is (${result.tip.map((v) => v.toFixed(3)).join(", ")}) m in world coordinates. Its rotation is Rz(yaw) Ry(pitch) Rx(roll). Changing rotation preserves the origin; changing translation moves it. Predict where the local X axis points when yaw increases by 90°. This guide uses a fixed template.`
        : `At θ₁ = ${((state.q1 * 180) / Math.PI).toFixed(1)}° and θ₂ = ${((state.q2 * 180) / Math.PI).toFixed(1)}°, the end effector is (${result.tip[0].toFixed(3)}, ${result.tip[1].toFixed(3)}) m. The second link rotates by θ₁ + θ₂ relative to the world. To investigate “${question.slice(0, 180)}”, change one joint while keeping the other fixed. Predict which coordinates change, then explain why. This local guide uses a fixed teaching template; it does not interpret arbitrary questions.`,
    );
    setQuestion("");
  }
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setPage("Overview");
            setMobile(false);
          }}
        >
          <div className="brand-symbol">
            <Box size={25} />
          </div>
          <div>
            ROBOTICS<span>MASTERY ACADEMY</span>
          </div>
        </a>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <nav>
          {nav.map(([name, Icon]) => (
            <button
              key={name}
              aria-current={page === name ? "page" : undefined}
              className={`nav-item ${page === name ? "active" : ""}`}
              onClick={() => {
                if (name === "Laboratories") openLesson(19, "lab");
                else {
                  if (name === "Video library") setVideoLessonFilter(undefined);
                  setPage(name);
                }
                setMobile(false);
              }}
            >
              <Icon size={18} />
              {name}
              {name === "Laboratories" && <span className="nav-count">2</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-progress">
          <div className="small-icon">
            <GraduationCap size={21} />
          </div>
          <div className="progress-line">
            <i style={{ width: `${Math.min(100, evidence.length * 5)}%` }} />
          </div>
          <span>{evidence.length} experiments recorded</span>
        </div>
        <button
          className={`nav-item settings ${page === "Settings" ? "active" : ""}`}
          aria-current={page === "Settings" ? "page" : undefined}
          onClick={() => {
            setPage("Settings");
            setMobile(false);
          }}
        >
          <Settings size={18} />
          Settings
        </button>
        <div className="profile">
          <div className="avatar">RC</div>
          <div>
            <b>Your learning workspace</b>
            <span>Independent robotics learner</span>
          </div>
          <span className="online" />
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            aria-label="Toggle navigation"
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
          >
            <Menu size={20} />
          </button>
          <div className="breadcrumb">
            Academy <ChevronRight size={14} /> <b>{page}</b>
          </div>
          <div className="top-right">
            <span className="local-pill">
              <i />
              LOCAL LEARNING MODE
            </span>
            <span className="top-avatar">RC</span>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">THE INTERACTIVE ROBOTICS WORKSPACE</div>
              <h1>
                {page === "Laboratories"
                  ? "From equations to intuition."
                  : page === "Overview"
                    ? "Your journey to robotics mastery."
                    : page}
              </h1>
              <p>
                {page === "Laboratories"
                  ? "Explore the mathematics. Move the robot. Understand what changes."
                  : "Learn from first principles, experiment with purpose, and build independent understanding."}
              </p>
            </div>
            <button
              className="outline-button"
              onClick={() => setPage("Learning pathway")}
            >
              <BookOpen size={16} />
              Learning path
              <ArrowUpRight size={15} />
            </button>
          </div>
          {page === "Laboratories" ? (
            <>
              <div className="lesson-path">
                <span className="phase-tag">
                  PHASE {active.phase + 1 < 10 ? "0" : ""}
                  {active.phase + 1}
                </span>
                <span>{phases[active.phase].name}</span>
                <ChevronRight size={14} />
                <b>Lesson {String(lesson).padStart(2, "0")}</b>
                <span className="lesson-path-right">
                  <i />
                  {lessonView === "lab"
                    ? "Interactive laboratory"
                    : "Lesson materials + practice"}
                </span>
              </div>
              <div className="lesson-view-switch">
                <button
                  className={lessonView === "materials" ? "selected" : ""}
                  onClick={() => {
                    setLessonView("materials");
                    setPlaying(false);
                  }}
                >
                  <BookOpen size={15} />
                  Read lesson
                </button>
                {active.available && (
                  <button
                    className={lessonView === "lab" ? "selected" : ""}
                    onClick={() => setLessonView("lab")}
                  >
                    <FlaskConical size={15} />
                    Interactive lab
                  </button>
                )}
                <span>
                  {active.available
                    ? "Reading, practice and a matching 3D laboratory"
                    : labLinks(active.id).length
                      ? "Reading, practice and linked topic-specific experiments"
                      : "Reading, worked reasoning and independent practice"}
                </span>
              </div>
              {lessonView === "lab" && (
                <ExperimentGuide
                  guidance={experimentGuidance(
                    mode === "frames" ? "legacy-frames" : "legacy-2r",
                  )}
                />
              )}
              <div
                className={`learning-grid ${lessonView === "materials" ? "outline-grid" : right ? "" : "hide-professor"}`}
              >
                <section className="curriculum-panel panel">
                  <div className="panel-heading">
                    <h2>Learning path</h2>
                    <span>50 lessons</span>
                  </div>
                  <div className="path-intro">
                    <div className="path-icon">
                      <Compass size={18} />
                    </div>
                    <div>
                      <b>Your next discovery</b>
                      <span>Understanding through doing</span>
                    </div>
                  </div>
                  <div className="phase-list">
                    {phases.map((p, i) => (
                      <div className="phase-block" key={p.name}>
                        <button
                          className={`phase-button ${phase === i ? "selected" : ""}`}
                          onClick={() => setPhase(phase === i ? -1 : i)}
                        >
                          <span className="phase-number">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span>{p.name}</span>
                          {phase === i ? (
                            <ChevronDown size={13} />
                          ) : (
                            <ChevronRight size={13} />
                          )}
                        </button>
                        {phase === i && (
                          <div className="lesson-list">
                            {lessons
                              .filter((l) => l.phase === i)
                              .map((l) => (
                                <button
                                  key={l.id}
                                  className={l.id === lesson ? "current" : ""}
                                  onClick={() => openLesson(l.id)}
                                >
                                  <span className="lesson-dot" />
                                  <span>
                                    <small>LESSON {l.id}</small>
                                    {l.title}
                                    {!l.available && (
                                      <em>Reading + practice</em>
                                    )}
                                  </span>
                                  {l.id === lesson && (
                                    <span className="current-indicator" />
                                  )}
                                </button>
                              ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="path-footer">
                    <Target size={16} />
                    <span>
                      Mastery comes from evidence,
                      <br />
                      not lessons checked off.
                    </span>
                  </div>
                </section>
                {lessonView === "materials" ? (
                  <CourseLesson
                    key={lesson}
                    id={lesson}
                    onOpen={openLesson}
                    onVideos={openVideos}
                    onLab={() => setLessonView("lab")}
                  />
                ) : (
                  <>
                    <section
                      className="lab-panel panel"
                      data-controls-collapsed={!labControlsExpanded}
                    >
                      <div className="lab-header">
                        <div>
                          <span className="section-kicker">
                            LAB {mode === "robot" ? "12" : "01"} ·{" "}
                            {active.available ? "INTERACTIVE" : "PREVIEW"}
                          </span>
                          <h2>
                            {mode === "robot"
                              ? "Two-link forward kinematics"
                              : "Coordinate frame explorer"}
                          </h2>
                        </div>
                        <button
                          className="icon-button"
                          aria-label={
                            right ? "Collapse professor" : "Show professor"
                          }
                          onClick={() => setRight(!right)}
                        >
                          <PanelRightClose size={18} />
                        </button>
                      </div>
                      <div className="lab-tabs">
                        <button
                          className={mode === "robot" ? "selected" : ""}
                          onClick={() => {
                            openLesson(19, "lab");
                          }}
                        >
                          <Box size={14} />
                          Robot laboratory
                        </button>
                        <button
                          className={mode === "frames" ? "selected" : ""}
                          onClick={() => {
                            openLesson(9, "lab");
                          }}
                        >
                          <Compass size={14} />
                          Coordinate frames
                        </button>
                      </div>
                      <div
                        className={`scene ${hidingResults ? "prediction-hidden" : ""}`}
                      >
                        {hidingResults && (
                          <div className="prediction-mask">
                            <Target size={26} />
                            <b>Predict before you observe.</b>
                            <span>
                              Choose a configuration with the controls below.
                              <br />
                              Enter your X prediction in the Experiment panel,
                              <br />
                              then compare to reveal the result.
                            </span>
                          </div>
                        )}
                        <div className="scene-top">
                          <span className="scene-badge">
                            <i />
                            LIVE SIMULATION
                          </span>
                          <select
                            aria-label="Camera view"
                            value={view}
                            onChange={(e) => setView(e.target.value)}
                          >
                            {["Isometric", "Top", "Front", "Side"].map((v) => (
                              <option key={v}>{v}</option>
                            ))}
                          </select>
                        </div>
                        <LabBoundary>
                          <LabScene
                            state={state}
                            frame={frame}
                            frames={frames}
                            workspace={workspace}
                            mode={mode}
                            view={view}
                          />
                        </LabBoundary>
                        <div className="scene-legend">
                          <span>
                            <i className="red" />X
                          </span>
                          <span>
                            <i className="green" />Y
                          </span>
                          <span>
                            <i className="blue" />Z
                          </span>
                          <b>Right-handed · metres</b>
                        </div>
                        <div className="scene-hint">
                          Drag to orbit · Scroll to zoom
                        </div>
                      </div>
                      <CollapsibleControls
                        expanded={labControlsExpanded}
                        onToggle={() => setLabControlsExpanded((open) => !open)}
                      >
                        <div className="joint-controls">
                          <div className="control-title">
                            <h3>
                              {mode === "robot"
                                ? "Joint configuration"
                                : "Frame rotation"}
                            </h3>
                            <span>Drag a slider to explore</span>
                          </div>
                          <div className="sliders">
                            {mode === "frames"
                              ? (["roll", "pitch", "yaw"] as const).map(
                                  (key) => (
                                    <div className="slider-control" key={key}>
                                      <div>
                                        <label htmlFor={key}>{key}</label>
                                        <output>
                                          {(
                                            (frame[key] * 180) /
                                            Math.PI
                                          ).toFixed(0)}
                                          °
                                        </output>
                                      </div>
                                      <input
                                        id={key}
                                        aria-label={`${key} rotation`}
                                        type="range"
                                        min={-180}
                                        max={180}
                                        value={(frame[key] * 180) / Math.PI}
                                        onChange={(e) =>
                                          setFrame((f) => ({
                                            ...f,
                                            [key]: radians(
                                              Number(e.target.value),
                                            ),
                                          }))
                                        }
                                      />
                                    </div>
                                  ),
                                )
                              : (["q1", "q2"] as const).map((key, i) => (
                                  <div className="slider-control" key={key}>
                                    <div>
                                      <label htmlFor={key}>
                                        Joint {i + 1} <span>θ{i + 1}</span>
                                      </label>
                                      <output>
                                        {((state[key] * 180) / Math.PI).toFixed(
                                          0,
                                        )}
                                        <small>°</small>
                                      </output>
                                    </div>
                                    <input
                                      id={key}
                                      aria-label={`Joint ${i + 1} angle`}
                                      type="range"
                                      min={-180}
                                      max={180}
                                      value={(state[key] * 180) / Math.PI}
                                      onChange={(e) => {
                                        setPlaying(false);
                                        setState((s) => ({
                                          ...s,
                                          [key]: radians(
                                            Number(e.target.value),
                                          ),
                                        }));
                                      }}
                                    />
                                    <div className="range-labels">
                                      <span>−180°</span>
                                      <span>0°</span>
                                      <span>180°</span>
                                    </div>
                                  </div>
                                ))}
                          </div>
                          {mode === "frames" && (
                            <div className="frame-translations">
                              {(["x", "y", "z"] as const).map((key) => (
                                <label key={key}>
                                  {key.toUpperCase()} (m)
                                  <input
                                    aria-label={`${key} translation`}
                                    type="range"
                                    min={-2}
                                    max={2}
                                    step={0.05}
                                    value={frame[key]}
                                    onChange={(e) =>
                                      setFrame((f) => ({
                                        ...f,
                                        [key]: Number(e.target.value),
                                      }))
                                    }
                                  />
                                  <output>{frame[key].toFixed(2)}</output>
                                </label>
                              ))}
                            </div>
                          )}
                          {mode === "robot" && (
                            <details className="link-details">
                              <summary>
                                Link dimensions{" "}
                                <span>
                                  {state.l1.toFixed(2)} m /{" "}
                                  {state.l2.toFixed(2)} m
                                </span>
                              </summary>
                              <div className="link-inputs">
                                {(["l1", "l2"] as const).map((k, i) => (
                                  <label key={k}>
                                    Link {i + 1} (m)
                                    <input
                                      aria-label={`Link ${i + 1} length`}
                                      type="number"
                                      min="0.2"
                                      max="3"
                                      step="0.1"
                                      value={state[k]}
                                      onChange={(e) =>
                                        setState((s) => ({
                                          ...s,
                                          [k]: Math.max(
                                            0.2,
                                            Math.min(
                                              3,
                                              Number(e.target.value) || 0.2,
                                            ),
                                          ),
                                        }))
                                      }
                                    />
                                  </label>
                                ))}
                              </div>
                            </details>
                          )}
                        </div>
                        <div className="simulation-toolbar">
                          <button
                            aria-label={
                              playing ? "Pause animation" : "Play animation"
                            }
                            className="play-button"
                            onClick={() => setPlaying(!playing)}
                          >
                            {playing ? <Pause size={15} /> : <Play size={15} />}
                          </button>
                          <button
                            className="text-button"
                            onClick={() =>
                              mode === "frames"
                                ? setFrame((f) => ({
                                    ...f,
                                    yaw: Math.min(Math.PI, f.yaw + radians(5)),
                                  }))
                                : setState((s) => ({
                                    ...s,
                                    q1: Math.min(Math.PI, s.q1 + radians(5)),
                                  }))
                            }
                          >
                            Step +5°
                          </button>
                          <button
                            className="icon-button"
                            aria-label="Reset laboratory"
                            onClick={reset}
                          >
                            <RotateCcw size={15} />
                          </button>
                          <span className="toolbar-divider" />
                          <label>
                            <input
                              type="checkbox"
                              checked={frames}
                              onChange={(e) => setFrames(e.target.checked)}
                            />
                            Frames
                          </label>
                          <label>
                            <input
                              type="checkbox"
                              checked={workspace}
                              onChange={(e) => setWorkspace(e.target.checked)}
                            />
                            Workspace
                          </label>
                          <span className="live-indicator">
                            Deterministic state
                          </span>
                        </div>
                      </CollapsibleControls>
                    </section>
                    {right && (
                      <aside className="professor panel">
                        <div className="panel-heading">
                          <h2>
                            <Sparkles size={16} />
                            Your professor
                          </h2>
                          <span className="mock-badge">LOCAL GUIDE</span>
                        </div>
                        <div className="professor-content">
                          <div className="professor-intro">
                            <div className="professor-avatar">
                              <GraduationCap size={24} />
                            </div>
                            <div>
                              <b>Let’s build your intuition.</b>
                              <span>First principles, one step at a time.</span>
                            </div>
                          </div>
                          <div className="adept-label">THE PHYSICAL IDEA</div>
                          <h3>
                            {mode === "robot"
                              ? "Where does the robot’s hand go?"
                              : "A frame is a measuring tool."}
                          </h3>
                          <p>
                            {mode === "robot"
                              ? "Imagine your shoulder and elbow. Turning your shoulder moves your entire arm. Turning your elbow moves only your forearm."
                              : "Imagine holding a ruler while you turn. The point stays in place, but its coordinates change when you measure it in a different frame."}
                          </p>
                          <div className="insight">
                            <span>THE KEY INSIGHT</span>
                            <p>
                              {mode === "robot" ? (
                                <>
                                  The second link’s world angle is{" "}
                                  <b>θ₁ + θ₂</b>, because its joint is attached
                                  to the first link.
                                </>
                              ) : (
                                <>
                                  The local axes rotate together. A rotation
                                  changes orientation while preserving lengths
                                  and angles.
                                </>
                              )}
                            </p>
                          </div>
                          <div className="adept-label">
                            FROM IDEA TO EQUATION
                          </div>
                          <p>
                            {mode === "robot"
                              ? "Project each link onto the world axes, then add the contributions."
                              : "A local vector is rotated into the world axes, then translated by the frame origin."}
                          </p>
                          <div className="professor-equation">
                            <MathText
                              tex={
                                mode === "robot"
                                  ? String.raw`x = l_1\cos\theta_1 + l_2\cos(\theta_1+\theta_2)`
                                  : String.raw`p_W = R_z(\psi)R_y(\beta)R_x(\alpha)p_L+t`
                              }
                            />
                          </div>
                          <p className="muted">
                            Angles in radians. Lengths in metres.
                            <br />
                            Positive rotation is counterclockwise about +Z.
                          </p>
                          <div className="worked-example">
                            <span className="adept-label">
                              A WORKED EXAMPLE · YOUR STATE
                            </span>
                            <p>
                              {hidingResults
                                ? "Calculate your prediction before revealing the numerical result."
                                : mode === "robot"
                                  ? `At θ₁ = ${((state.q1 * 180) / Math.PI).toFixed(0)}° and θ₂ = ${((state.q2 * 180) / Math.PI).toFixed(0)}°, project links of ${state.l1.toFixed(2)} m and ${state.l2.toFixed(2)} m. Their X contributions sum to ${result.tip[0].toFixed(3)} m; Y sums to ${result.tip[1].toFixed(3)} m.`
                                  : `The local origin [0,0,0,1] maps to [${frame.x.toFixed(2)},${frame.y.toFixed(2)},${frame.z.toFixed(2)},1] in world coordinates. Rotation changes local axis directions, while translation sets the origin.`}
                            </p>
                          </div>
                          <div className="experiment-card">
                            <div>
                              <FlaskConical size={16} />
                              <b>Try an experiment</b>
                            </div>
                            <p>
                              {mode === "robot"
                                ? "Set θ₂ to 0°. Keep θ₁ fixed. What happens to the distance from the base to the hand?"
                                : "Set roll and pitch to 0°. Change yaw. Which local axis stays aligned with world Z?"}
                            </p>
                            <button
                              onClick={() => {
                                if (mode === "robot")
                                  setState((s) => ({ ...s, q2: 0 }));
                                else
                                  setFrame((f) => ({
                                    ...f,
                                    roll: 0,
                                    pitch: 0,
                                  }));
                                setPlaying(false);
                                setStatus(
                                  mode === "robot"
                                    ? "Straight-arm experiment loaded. Distance is l₁ + l₂. Why does the direction still depend on θ₁?"
                                    : "Frame experiment loaded. Rotate yaw: local Z stays aligned with world Z.",
                                );
                              }}
                            >
                              Explore this configuration
                              <ArrowRight size={14} />
                            </button>
                          </div>
                          {answer && !hidingResults && (
                            <div className="guide-answer">{answer}</div>
                          )}
                        </div>
                        <form
                          className="ask-professor"
                          onSubmit={(e) => {
                            e.preventDefault();
                            ask();
                          }}
                        >
                          <input
                            aria-label="Ask the local guide"
                            placeholder="Explore a question…"
                            value={question}
                            onChange={(e) => setQuestion(e.target.value)}
                          />
                          <button aria-label="Ask professor">
                            <Send size={16} />
                          </button>
                        </form>
                        <div className="mock-note">
                          Deterministic mock tutor · No external AI connected
                        </div>
                      </aside>
                    )}
                  </>
                )}
              </div>
              {active.available && lessonView === "lab" && (
                <>
                  <section className="math-panel panel">
                    <div className="math-tabs">
                      {[
                        "Equations",
                        "Transformation matrix",
                        "Experiment",
                        "Python",
                      ].map((t) => (
                        <button
                          className={tab === t ? "selected" : ""}
                          onClick={() => setTab(t)}
                          key={t}
                        >
                          {t === "Equations" ? (
                            <span>ƒx</span>
                          ) : t === "Transformation matrix" ? (
                            <Box size={15} />
                          ) : t === "Experiment" ? (
                            <FlaskConical size={15} />
                          ) : (
                            <Code2 size={15} />
                          )}{" "}
                          {t}
                        </button>
                      ))}
                      <span className="math-tabs-right">
                        <i />
                        Synchronized with your robot
                      </span>
                    </div>
                    {tab === "Equations" ? (
                      <div className="equation-grid">
                        <div className="equation-block">
                          <span className="section-kicker">
                            {mode === "robot"
                              ? "FORWARD KINEMATICS"
                              : "RIGID FRAME TRANSFORM"}
                          </span>
                          <MathText
                            tex={
                              mode === "robot"
                                ? String.raw`x = l_1\cos\theta_1+l_2\cos(\theta_1+\theta_2)`
                                : String.raw`R = R_z(\psi)R_y(\beta)R_x(\alpha)`
                            }
                          />
                          <MathText
                            tex={
                              mode === "robot"
                                ? String.raw`y = l_1\sin\theta_1+l_2\sin(\theta_1+\theta_2)`
                                : String.raw`p_W = R p_L + t`
                            }
                          />
                        </div>
                        <div className="position-block">
                          <span className="section-kicker">
                            {mode === "robot"
                              ? "END-EFFECTOR POSITION"
                              : "LOCAL ORIGIN IN WORLD"}
                          </span>
                          <div className="coordinates">
                            {result.tip.map((v, i) => (
                              <div key={i}>
                                <label className={["x", "y", "z"][i]}>
                                  {["X", "Y", "Z"][i]}
                                </label>
                                <b data-testid={`position-${i}`}>
                                  {v.toFixed(3)}
                                </b>
                                <small>m</small>
                              </div>
                            ))}
                          </div>
                          <p>
                            {mode === "robot"
                              ? `Orientation φ = ${((result.orientation * 180) / Math.PI).toFixed(1)}° about +Z`
                              : `Roll ${((frame.roll * 180) / Math.PI).toFixed(0)}° · Pitch ${((frame.pitch * 180) / Math.PI).toFixed(0)}° · Yaw ${((frame.yaw * 180) / Math.PI).toFixed(0)}°`}
                          </p>
                        </div>
                        <div className="learning-note">
                          <div>
                            <Target size={17} />
                            <b>Make the connection</b>
                          </div>
                          <p>
                            Move one joint. Watch the robot and the numbers
                            change together.
                          </p>
                          <button onClick={() => setTab("Experiment")}>
                            Predict, then observe
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      </div>
                    ) : tab === "Transformation matrix" ? (
                      <div className="matrix-content">
                        <div>
                          <h3>Local frame pose in world coordinates</h3>
                          <p>
                            T maps tool coordinates into world coordinates:
                            p_world = T p_tool.
                          </p>
                        </div>
                        <div className="matrix">
                          {result.matrix.flat().map((v, i) => (
                            <span key={i}>{v.toFixed(3)}</span>
                          ))}
                        </div>
                        <p>
                          R occupies the upper-left 3 × 3 block. Translation is
                          the final column in metres.
                        </p>
                      </div>
                    ) : tab === "Experiment" ? (
                      <div className="prediction-content">
                        <div>
                          <h3>Predict → observe → explain</h3>
                          <p>
                            Choose your next configuration with the controls,
                            then predict its X coordinate. Results stay hidden
                            until you compare.
                          </p>
                        </div>
                        <label>
                          Your prediction (metres)
                          <input
                            type="number"
                            step=".01"
                            value={prediction}
                            onChange={(e) => setPrediction(e.target.value)}
                            aria-label="Predicted X coordinate"
                            placeholder="e.g. 1.25"
                          />
                        </label>
                        <button className="primary-button" onClick={record}>
                          Compare & record
                          <ArrowRight size={15} />
                        </button>
                        <small>
                          This records experiment evidence. It does not award
                          mastery.
                        </small>
                      </div>
                    ) : (
                      <div className="python-content">
                        <div>
                          <h3>Implement it from first principles</h3>
                          <p>
                            Compare this algorithm with the live equations. Code
                            execution is unavailable until an isolated runner is
                            configured.
                          </p>
                        </div>
                        <textarea
                          aria-label="Python exercise editor"
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                          spellCheck={false}
                        />
                        <button
                          className="outline-button"
                          onClick={() => {
                            navigator.clipboard.writeText(code).then(
                              () => setStatus("Python code copied."),
                              () =>
                                setStatus(
                                  "Copy unavailable; select the code manually.",
                                ),
                            );
                          }}
                        >
                          Copy Python code
                        </button>
                      </div>
                    )}
                  </section>
                  <SceneTutor
                    context={{
                      version: 1,
                      labId: mode === "frames" ? "legacy-frames" : "legacy-2r",
                      concept:
                        mode === "frames"
                          ? "Frame pose"
                          : "Two-link forward kinematics",
                      parameters: mode === "frames" ? frame : state,
                      results: { position: result.tip, matrix: result.matrix },
                      view: { camera: view, frames, workspace, playing },
                      guidance: experimentGuidance(
                        mode === "frames" ? "legacy-frames" : "legacy-2r",
                      ),
                      prediction,
                    }}
                  />
                  <div className="bottom-note">
                    <span>
                      <Check size={14} />
                      One mathematical state. Every view in sync.
                    </span>
                    <span>
                      Explore freely. Mastery is earned through understanding.
                    </span>
                  </div>
                </>
              )}
            </>
          ) : (
            <section className="other-view">
              {page === "Learning pathway" ? (
                <AdaptivePath />
              ) : page === "Insights & connections" ? (
                <KnowledgeExplorer />
              ) : page === "Six-axis pose IK" ? (
                <PoseIKAcademy />
              ) : page === "Learning team" ? (
                <LearningTeam initialLesson={lesson} robot={state} />
              ) : page === "Dynamics & control" ? (
                <CoupledDynamics />
              ) : page === "Kinematics & planning" ? (
                <PlanningAcademy />
              ) : page === "Mechanisms & Jacobians" ? (
                <EngineeringAcademy />
              ) : page === "Spatial laboratories" ? (
                <SpatialLaboratories />
              ) : page === "Mastery workshop" ? (
                <MasteryWorkshop />
              ) : page === "Overview" ? (
                <>
                  <div className="welcome-card">
                    <div>
                      <span className="section-kicker">LEARN BY BUILDING</span>
                      <h2>
                        Make robotics
                        <br />
                        make sense.
                      </h2>
                      <p>
                        Start with a coordinate frame. Build an arm.
                        <br />
                        Connect every equation to something you can move.
                      </p>
                      <button
                        className="primary-button"
                        onClick={() => openLesson(19, "lab")}
                      >
                        Enter the robotics lab
                        <ArrowRight size={17} />
                      </button>
                    </div>
                    <div className="hero-glyph">
                      <Box size={130} strokeWidth={0.7} />
                      <span>THINK · EXPERIMENT · UNDERSTAND</span>
                    </div>
                  </div>
                  <div className="overview-cards">
                    {[
                      ["50", "Core lesson materials"],
                      ["02", "Interactive laboratories"],
                      [String(evidence.length), "Recorded experiments"],
                    ].map(([value, title]) => (
                      <article className="panel" key={title}>
                        <span>{title}</span>
                        <strong>{value}</strong>
                      </article>
                    ))}
                  </div>
                  <h2>Start with an experiment</h2>
                  <div className="course-cards">
                    {[
                      [
                        9,
                        "Coordinate frame explorer",
                        "See how local and world axes describe the same space.",
                      ],
                      [
                        19,
                        "Two-link forward kinematics",
                        "Discover how joint angles become hand positions.",
                      ],
                    ].map(([id, title, text]) => (
                      <button
                        className="panel course-card"
                        key={id}
                        onClick={() => openLesson(Number(id), "lab")}
                      >
                        <Compass size={26} />
                        <h3>{title}</h3>
                        <p>{text}</p>
                        <span>
                          Open laboratory <ArrowRight size={16} />
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              ) : page === "Video library" ? (
                <VideoLibrary
                  key={videoLessonFilter ?? "all"}
                  initialLesson={videoLessonFilter}
                  onLesson={openLesson}
                />
              ) : page === "Curriculum" ? (
                <>
                  <div className="view-banner">
                    <BookOpen />
                    <div>
                      <h2>A foundation for independent mastery</h2>
                      <p>
                        50 first-edition lessons across eight phases. Every
                        lesson includes explanations, a technical walkthrough, a
                        worked example, practice with solutions and reference
                        code. Two lessons also have interactive 3D labs.
                      </p>
                    </div>
                  </div>
                  {phases.map((p, i) => (
                    <details
                      className="panel curriculum-details"
                      key={p.name}
                      open={i === 2}
                    >
                      <summary>
                        <span className="phase-number">{i + 1}</span>
                        {p.name}
                        <span>{p.titles.length} lessons</span>
                      </summary>
                      {lessons
                        .filter((l) => l.phase === i)
                        .map((l) => (
                          <button onClick={() => openLesson(l.id)} key={l.id}>
                            <span>{String(l.id).padStart(2, "0")}</span>
                            <b>{l.title}</b>
                            <small>
                              Prerequisites:{" "}
                              {l.prerequisites.join(", ") || "none"} ·{" "}
                              {l.available
                                ? "Lesson + practice + 3D lab"
                                : "Lesson + practice"}
                            </small>
                            <ArrowRight size={15} />
                          </button>
                        ))}
                    </details>
                  ))}
                </>
              ) : page === "Knowledge review" || page === "Assessments" ? (
                <>
                  <a className="outline-button" href="/?view=mastery">
                    Open adaptive mastery workshop
                  </a>
                  <StudyLibrary
                    mode={page === "Assessments" ? "practice" : "review"}
                    onOpen={openStudySection}
                  />
                </>
              ) : page === "My progress" ? (
                <>
                  <div className="view-banner">
                    <Target />
                    <div>
                      <h2>
                        {page === "My progress"
                          ? "Evidence before achievement"
                          : page === "Knowledge review"
                            ? "Revisit, explain, and retain"
                            : "Independent understanding takes evidence"}
                      </h2>
                      <p>
                        {evidence.length} prediction experiments recorded.
                        Inspect recorded practice, independent implementation,
                        review reports and due retrieval separately below. No
                        overall mastery is inferred from these records.
                      </p>
                    </div>
                    <button className="outline-button" onClick={exportProgress}>
                      <Download size={16} />
                      Export progress
                    </button>
                  </div>
                  <div className="view-banner">
                    <Compass />
                    <div>
                      <h3>Spatial evidence</h3>
                      <p>
                        Review saved spatial predictions, misconception checks,
                        transfer cases and ungraded explanations. These are
                        included in the progress export.
                      </p>
                    </div>
                    <button
                      className="outline-button"
                      onClick={() => setPage("Spatial laboratories")}
                    >
                      Review spatial experiments
                    </button>
                  </div>
                  <PracticeProgress onOpen={openLesson} />
                  <div className="panel evidence-table">
                    <h3>Experiment history</h3>
                    {evidence.length === 0 ? (
                      <p>
                        No evidence yet. Predict an end-effector position in the
                        lab, then record your observation.
                      </p>
                    ) : (
                      <table>
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Prediction X</th>
                            <th>Observed X</th>
                            <th>Error</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {evidence.map((e, i) => (
                            <tr key={i}>
                              <td>{new Date(e.date).toLocaleDateString()}</td>
                              <td>{e.prediction.toFixed(3)} m</td>
                              <td>{e.actual.toFixed(3)} m</td>
                              <td>{e.error.toFixed(3)} m</td>
                              <td>Experiment only</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                  <div className="panel evidence-table">
                    <h3>Independent evidence by dimension</h3>
                    <p>
                      Inspect concept, spatial, derivation, numerical,
                      diagnosis, transfer, implementation and delayed-recall
                      evidence separately.
                    </p>
                    <p>
                      No overall mastery is inferred from reading or simulation
                      interaction. Free-form explanations and drafts remain
                      ungraded.
                    </p>
                    <a
                      className="outline-button"
                      href="/?view=knowledge&tool=evidence"
                    >
                      Inspect competency evidence
                    </a>
                    <a
                      className="outline-button"
                      href="/?view=engineering&lab=j12"
                    >
                      Complete the independent Jacobian capstone
                    </a>
                  </div>
                </>
              ) : page === "Python exercises" ? (
                <>
                  <a className="outline-button" href="/?view=mastery">
                    Run isolated Python exercises in the mastery workshop
                  </a>
                  <StudyLibrary mode="python" onOpen={openStudySection} />
                </>
              ) : page === "Projects" ? (
                <ProjectWorkbook onOpen={openLesson} />
              ) : (
                <div className="panel standalone">
                  <Settings />
                  <h2>Local learning environment</h2>
                  <p>
                    Internal units: radians and metres. Coordinates:
                    right-handed, Z up. Interface joint controls: degrees.
                  </p>
                  <p>
                    Progress is stored in this browser. External AI is
                    disconnected. ROS 2 uses a separate, planned integration.
                  </p>
                  <button className="outline-button" onClick={exportProgress}>
                    <Download size={16} />
                    Export learning evidence
                  </button>
                </div>
              )}
            </section>
          )}
          {status && (
            <div className="status" role="status">
              <span>{status}</span>
              <button
                aria-label="Dismiss message"
                onClick={() => setStatus("")}
              >
                ×
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
