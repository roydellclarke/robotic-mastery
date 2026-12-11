"use client";
import { deepCourse } from "../lib/deep-course";
import { labLinks, knowledgeEdges } from "../lib/knowledge";
import { lessons } from "../lib/curriculum";
import PhysicalExplorer from "./PhysicalExplorer";
import RosInterfaceExplorer from "./RosInterfaceExplorer";
export default function DeepCourse({ id }: { id: number }) {
  const d = deepCourse[id];
  if (!d || id === 23) return null;
  return (
    <section
      className="course-section deep-course"
      id="causal-experiment"
      aria-label="First principles reconstruction"
    >
      <h3>Build the missing connections</h3>
      <p>{d.question}</p>
      <p>
        <strong>Learning objective:</strong> Reconstruct the relationship from
        its physical assumptions, reproduce the example with units, and diagnose
        what changes when one input changes.
      </p>
      <p>
        Prior concepts:{" "}
        {knowledgeEdges
          .filter((e) => e.to === id)
          .map((e) => lessons[e.from - 1].title)
          .join(" · ") || "Start with quantities and their units"}
        .
      </p>
      {id >= 30 && id <= 45 && <PhysicalExplorer key={id} lesson={id} />}{" "}
      {id >= 46 && <RosInterfaceExplorer lesson={id} />}
      {labLinks(id).length > 0 && (
        <div className="knowledge-links">
          {labLinks(id).map((x) => (
            <a key={x.href} href={x.href}>
              Open causal demonstration: {x.label}
            </a>
          ))}
        </div>
      )}
      <p>
        <strong>Predict before manipulating:</strong> {d.experiment}
      </p>
      <details open>
        <summary>E · Work through every connection</summary>
        <ol>
          {d.worked.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ol>
      </details>
      <details open>
        <summary>T · Where the relationship comes from</summary>
        <ol>
          {d.bridges.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ol>
      </details>
      <h4>Special cases, assumptions and limits</h4>
      {d.limits.map((x, i) => (
        <p key={i}>{x}</p>
      ))}
      <h4>I · Fundamental insight</h4>
      <p>{d.insight}</p>
      <p>
        <strong>Independent reconstruction:</strong> Close the worked steps,
        state each symbol and unit, explain one sign or zero result, then solve
        the existing “Your turn” question without copying. Saved explanations
        remain ungraded; use the linked laboratory checkpoints for separate
        evidence.
      </p>
      <a href="/?view=knowledge">
        Inspect related concepts, misconceptions and evidence →
      </a>
    </section>
  );
}
