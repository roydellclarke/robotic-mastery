"use client";
import type { ReactNode } from "react";
import type { TransformLesson } from "../../lib/transform-lessons";
export function RelevancePanel({
  lesson,
  onExperiment,
}: {
  lesson: TransformLesson;
  onExperiment: () => void;
}) {
  return (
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
      <button onClick={onExperiment}>Show me: open the experiment</button>
    </article>
  );
}
export function WorkedPanel({
  lesson,
  onLoad,
  children,
}: {
  lesson: TransformLesson;
  onLoad: () => void;
  children?: ReactNode;
}) {
  return (
    <article>
      <span className="adept-letter">E · Worked example</span>
      <h3>Build the connection step by step</h3>
      <ol>
        {lesson.example.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ol>
      <button onClick={onLoad}>Load and manipulate this worked case</button>
      {children}
      <span className="adept-letter">P · Plain English</span>
      <p>{lesson.plain}</p>
      <span className="adept-letter">T · Formal construction and limits</span>
      <ol>
        {lesson.steps.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ol>
      {lesson.technical.map((x) => (
        <p key={x}>{x}</p>
      ))}
      <details>
        <summary>Computational reconstruction reference</summary>
        <pre>{lesson.python}</pre>
        <p>
          Compare this with your own implementation and known-case checks. A
          displayed reference is not an execution result or proof of mastery.
        </p>
      </details>
    </article>
  );
}
export function InsightPanel({ lesson }: { lesson: TransformLesson }) {
  return (
    <aside className="spatial-insight">
      <span className="adept-letter">I · Fundamental insight</span>
      <h3>{lesson.insight}</h3>
      <p>
        Verify it in the experiment, reproduce a numerical example and explain
        why it holds. Reading alone earns no mastery.
      </p>
    </aside>
  );
}
