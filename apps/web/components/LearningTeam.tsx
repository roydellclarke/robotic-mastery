"use client";
import { useEffect, useRef, useState } from "react";
import { lessons } from "../lib/curriculum";
import { courseMaterials } from "../lib/course";
import { adeptContent, AdeptDiagram } from "./AdeptBridge";
import { labLinks } from "../lib/knowledge";
import type { RobotState } from "../lib/math";
const roles = {
  auto: "Select the relevant specialist",
  curriculum: "Curriculum and prerequisites",
  professor: "First-principles professor",
  mathematics: "Mathematics and units",
  visualization: "Visualization and experiments",
  socratic: "Predictions and misconceptions",
  simulation: "Coding and simulation",
  assessment: "Independent evidence and remediation",
  research: "Source and scope review",
};
type Reply = {
  answer: string;
  focus: string;
  next_question: string;
  proposed_action: "open_lesson" | "open_experiment" | null;
  route: string[];
  mode: string;
  lesson: number;
  numerical_state?: unknown;
  sources?: { label: string; url: string }[];
  cached?: boolean;
};
export default function LearningTeam({
  initialLesson,
  robot,
}: {
  initialLesson: number;
  robot: RobotState;
}) {
  const [lesson, setLesson] = useState(initialLesson),
    [intent, setIntent] = useState("auto"),
    [question, setQuestion] = useState(""),
    [explanation, setExplanation] = useState(""),
    [includeRobot, setIncludeRobot] = useState(false),
    [availability, setAvailability] = useState({
      available: false,
      reason: "Checking optional specialist service…",
    }),
    [reply, setReply] = useState<Reply | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    fetch("/api/agents")
      .then((r) => r.json())
      .then(setAvailability)
      .catch(() =>
        setAvailability({
          available: false,
          reason:
            "Optional service unavailable; local lesson support works below.",
        }),
      );
    return () => controller.current?.abort();
  }, []);
  const material = courseMaterials[lesson],
    adept = adeptContent[lesson],
    link = labLinks(lesson)[0];
  async function ask() {
    setError("");
    setBusy(true);
    setReply(null);
    const abort = new AbortController();
    controller.current = abort;
    try {
      const r = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abort.signal,
        body: JSON.stringify({
          lesson,
          question,
          intent,
          explanation,
          robot: includeRobot ? robot : null,
          use_model: true,
        }),
      });
      const data = await r.json();
      if (!r.ok)
        throw Error(data.error || data.detail || "Specialist request failed");
      setReply(data);
    } catch (e) {
      if (!abort.signal.aborted)
        setError(
          e instanceof Error
            ? e.message
            : "Request failed. Your question is preserved.",
        );
    } finally {
      if (controller.current === abort) setBusy(false);
    }
  }
  return (
    <section
      className="engineering-academy learning-team"
      aria-label="Selective learning team"
    >
      <h2>Learning team · one question, relevant specialists</h2>
      <p>
        One deterministic orchestrator selects from eight ADK specialists. A
        model answer uses the chosen role and, when relevant, a source/scope
        reviewer. Mathematical results come from validated tools. Advice does
        not grade explanations or award mastery.
      </p>
      <p role="status">{availability.reason}</p>
      <label>
        Team lesson
        <select
          aria-label="Team lesson"
          value={lesson}
          onChange={(e) => {
            controller.current?.abort();
            setBusy(false);
            setLesson(+e.target.value);
            setReply(null);
            setError("");
          }}
        >
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.id}. {l.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Specialist
        <select
          aria-label="Team specialist"
          value={intent}
          onChange={(e) => setIntent(e.target.value)}
        >
          {Object.entries(roles).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Question
        <textarea
          aria-label="Specialist question"
          rows={3}
          value={question}
          maxLength={2000}
          onChange={(e) => setQuestion(e.target.value)}
        />
      </label>
      <label>
        Your explanation (optional, ungraded)
        <textarea
          aria-label="Specialist explanation"
          rows={3}
          value={explanation}
          maxLength={3000}
          onChange={(e) => setExplanation(e.target.value)}
        />
      </label>
      <label>
        <input
          aria-label="Include original 2R lab state"
          type="checkbox"
          checked={includeRobot}
          onChange={(e) => setIncludeRobot(e.target.checked)}
        />
        Include the original 2R laboratory snapshot (not the current state of
        another laboratory)
      </label>
      {includeRobot && (
        <p>
          q=[{robot.q1.toFixed(3)}, {robot.q2.toFixed(3)}] rad; links=[
          {robot.l1}, {robot.l2}] m. The Python server recomputes the pose and
          Jacobian.
        </p>
      )}
      <button
        disabled={busy || !availability.available || !question.trim()}
        onClick={ask}
      >
        {busy ? "Specialists are reviewing…" : "Ask configured model team"}
      </button>
      {busy && (
        <button
          onClick={() => {
            controller.current?.abort();
            setBusy(false);
          }}
        >
          Cancel specialist question
        </button>
      )}
      <p>
        Model requests occur only when you press Ask and may use your configured
        provider account. At most four model calls, 60 seconds and one question
        at a time; exact repeats may use a five-minute local cache. No generated
        code or arbitrary scene action is executed.
      </p>
      {error && <p role="alert">{error}</p>}
      {reply && (
        <article aria-label="Specialist response">
          <h3>Captured lesson {reply.lesson}</h3>
          <p>
            Route: {reply.route.join(" → ")} ·{" "}
            {reply.cached ? "cached" : reply.mode}
          </p>
          <p style={{ whiteSpace: "pre-wrap" }}>{reply.answer}</p>
          <p>
            <strong>Look at:</strong> {reply.focus}
          </p>
          <p>
            <strong>Reconstruct:</strong> {reply.next_question}
          </p>
          {reply.proposed_action === "open_lesson" && (
            <a href={`/?lesson=${reply.lesson}`}>Open the captured lesson</a>
          )}
          {reply.proposed_action === "open_experiment" &&
            labLinks(reply.lesson)[0] && (
              <a href={labLinks(reply.lesson)[0].href}>
                Open the declared experiment
              </a>
            )}
          <details>
            <summary>Server-recomputed numerical snapshot</summary>
            <pre>{JSON.stringify(reply.numerical_state, null, 2)}</pre>
          </details>
          <p>
            Model explanation is advisory; numerical output is authoritative
            only in the recomputed snapshot. Reading this answer grants no
            evidence.
          </p>
        </article>
      )}
      <article aria-label="Authored local team support">
        <h3>Local authored lesson support</h3>
        <p>
          This is the existing lesson material, available without the API or
          credentials. It does not interpret your question. Use it to identify
          the missing relationship and open the complete worked lesson.
        </p>
        <h4>A · Familiar analogy</h4>
        <p>{adept.analogy}</p>
        <p>
          <strong>Limit:</strong> {adept.boundary}
        </p>
        <h4>D · The actual concept relationship</h4>
        <AdeptDiagram id={lesson} />
        <h4>E · Reproduce the fixed example</h4>
        <p>{material.example.problem}</p>
        <ol>
          {material.example.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p>{material.example.result}</p>
        <h4>P · Plain English</h4>
        <p>{adept.plain}</p>
        <h4>T · Notation and derivation</h4>
        <p>{material.symbols}</p>
        <ol>
          {material.derivation.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p>
          <strong>Diagnose:</strong> {material.misconception}
        </p>
        <a href={`/?lesson=${lesson}`}>
          Open the full lesson and deeper reconstruction
        </a>
        {link && (
          <p>
            <a href={link.href}>Open the topic-specific experiment</a>
          </p>
        )}
      </article>
    </section>
  );
}
