"use client";
import { useEffect, useRef, useState } from "react";
import type { SceneContext } from "../lib/scene-tutor";
type Reply = {
  question: string;
  answer: string;
  focus: string;
  model: string;
  labId: string;
  captured: string;
  action: boolean;
  scene: string;
};
export function ExperimentGuide({
  guidance,
  onSetup,
}: {
  guidance: SceneContext["guidance"];
  onSetup?: () => void;
}) {
  return (
    <aside
      className="experiment-guide"
      aria-label="What to take from this experiment"
    >
      <h3>What should I learn from this view?</h3>
      <ol>
        <li>
          <strong>Look:</strong> {guidance.notice}
        </li>
        <li>
          <strong>Predict, then change:</strong> {guidance.change}
        </li>
        <li>
          <strong>Check the takeaway:</strong> {guidance.takeaway}
        </li>
      </ol>
      {onSetup && (
        <button onClick={onSetup}>Set up the guided experiment</button>
      )}
    </aside>
  );
}
export default function SceneTutor({
  context,
  onSetup,
}: {
  context: SceneContext;
  onSetup?: () => void;
}) {
  const [available, setAvailable] = useState(false),
    [model, setModel] = useState(""),
    [question, setQuestion] = useState(""),
    [replies, setReplies] = useState<Reply[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const requestId = useRef(0),
    activeLab = useRef(context.labId);
  activeLab.current = context.labId;
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/scene-tutor", { signal: controller.signal })
      .then((r) => r.json())
      .then((s) => {
        setAvailable(s.available === true);
        setModel(s.model || "");
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  useEffect(() => {
    requestId.current++;
    setBusy(false);
    setQuestion("");
    setError("");
  }, [context.labId]);
  const current = replies.filter((r) => r.labId === context.labId),
    latest = current.at(-1),
    changed = latest && latest.scene !== JSON.stringify(context);
  async function ask() {
    if (!question.trim() || busy) return;
    const id = ++requestId.current,
      snapshot = structuredClone(context),
      text = question.trim(),
      captured = new Date().toISOString(),
      scene = JSON.stringify(context);
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/scene-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: text,
          context: snapshot,
          history: current.slice(-4).flatMap((x) => [
            { role: "user", content: x.question },
            { role: "assistant", content: x.answer },
          ]),
        }),
      });
      const data = await r.json();
      if (id !== requestId.current || activeLab.current !== snapshot.labId)
        return;
      if (!r.ok || typeof data.answer !== "string") {
        setError(data.error || "The professor could not answer.");
        return;
      }
      setReplies((a) => [
        ...a,
        {
          question: text,
          answer: data.answer,
          focus: data.focus || "",
          model: data.model || model,
          labId: snapshot.labId,
          captured,
          action:
            data.suggestedAction === "guided-experiment" && !!snapshot.action,
          scene,
        },
      ]);
      setQuestion("");
    } catch {
      if (id === requestId.current)
        setError(
          "The request failed. Your question and current experiment are preserved.",
        );
    } finally {
      if (id === requestId.current) setBusy(false);
    }
  }
  return (
    <section className="scene-tutor" aria-label="Ask about this 3D view">
      <h3>Ask about what you are seeing</h3>
      <p>
        {available
          ? `Configured model: ${model}. Your question sends this lab’s current settings, results and visible overlays.`
          : "LLM not connected yet. You can compose a question; the experiment guide above works without a model."}{" "}
        The professor receives structured scene state, not an image of the
        canvas. It explains the mathematics; it does not grade mastery.
      </p>
      <div className="scene-tutor-prompts">
        {[
          "What am I supposed to notice here?",
          "I am fuzzy. Explain the smallest missing connection.",
          "Why did the arrows change when I changed the control?",
          "What should I predict before changing one input?",
        ].map((s) => (
          <button key={s} onClick={() => setQuestion(s)}>
            {s}
          </button>
        ))}
      </div>
      <label>
        Your question about this view
        <textarea
          aria-label="Question about the 3D view"
          rows={3}
          maxLength={2000}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
      </label>
      <button disabled={busy || !question.trim() || !available} onClick={ask}>
        {busy ? "Professor is considering this scene…" : "Ask the professor"}
      </button>
      <details>
        <summary>Exactly what context will be sent</summary>
        <pre>{JSON.stringify(context, null, 2)}</pre>
      </details>
      {!available && (
        <details>
          <summary>Connect a model later</summary>
          <p>
            Configure a server-only chat-completions-compatible endpoint, model
            identifier and key in apps/web/.env.local, then restart the web
            server. Set ACADEMY_LLM_ENABLED=1 only when ready to send requests.
            No key belongs in the browser. See docs/SCENE_TUTOR.md.
          </p>
        </details>
      )}
      {error && <p role="alert">{error}</p>}
      {changed && (
        <p className="scene-tutor-stale">
          The scene has changed since the last answer. Ask again to discuss the
          current state.
        </p>
      )}
      {current.map((r, i) => (
        <article key={i}>
          <h4>{r.question}</h4>
          <p className="scene-tutor-answer">{r.answer}</p>
          <p>
            <strong>Look here:</strong> {r.focus}
          </p>
          <small>
            {r.model} · captured {new Date(r.captured).toLocaleTimeString()} ·{" "}
            {r.labId}
          </small>
          {r.action && onSetup && (
            <button onClick={onSetup}>
              {context.action?.label || "Load guided experiment"}
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
