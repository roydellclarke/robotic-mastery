"use client";
import { useEffect, useState } from "react";
import { lessons } from "../lib/curriculum";
import { emptySources, type EvidenceSources } from "../lib/knowledge";
import { loadCapstone, capstoneKey } from "../lib/jacobian-capstone";
import {
  loadEngineeringBook,
  engineeringEvidenceKey,
} from "../lib/engineering-evidence";
import { loadPortfolio, storageKey } from "../lib/mastery";
import { loadRetrieval, retrievalKey } from "../lib/spatial-retrieval";
import { loadSpatialNotebook, spatialStorageKey } from "../lib/spatial";
import { loadTransformNotebook, transformStorageKey } from "../lib/transforms";
import {
  loadAdvancedNotebook,
  advancedStorageKey,
} from "../lib/advanced-spatial";
import { learningSteps, recordedPracticeLessons } from "../lib/adaptive-path";
export default function AdaptivePath() {
  const [target, setTarget] = useState(24),
    [sources, setSources] = useState<EvidenceSources>(emptySources),
    [practice, setPractice] = useState<number[]>([]),
    [now, setNow] = useState(0),
    [error, setError] = useState("");
  function refresh() {
    try {
      const get = (key: string) => localStorage.getItem(key);
      setSources({
        capstone: loadCapstone(get(capstoneKey)),
        engineering: loadEngineeringBook(get(engineeringEvidenceKey)),
        workshop: loadPortfolio(get(storageKey)),
        retrieval: loadRetrieval(get(retrievalKey)),
        spatial: loadSpatialNotebook(get(spatialStorageKey)),
        transforms: loadTransformNotebook(get(transformStorageKey)),
        advanced: loadAdvancedNotebook(get(advancedStorageKey)),
      });
      setPractice(recordedPracticeLessons(get));
      setNow(Date.now());
      setError("");
    } catch {
      setError(
        "Progress could not be read. You can still explore the selected lesson.",
      );
      setNow(Date.now());
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  const steps = learningSteps(target, sources, now, practice);
  return (
    <section
      className="engineering-academy"
      aria-label="Evidence-based learning pathway"
    >
      <h2>Choose the next evidence opportunity</h2>
      <p>
        This pathway prioritizes current failed checks, real due numerical
        retrieval and prerequisites with no mapped case. It uses recorded
        formative evidence, not reading counts. It does not certify prerequisite
        mastery or automatically advance the curriculum.
      </p>
      <label>
        Target lesson
        <select
          aria-label="Path target lesson"
          value={target}
          onChange={(e) => setTarget(+e.target.value)}
        >
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.id}. {l.title}
            </option>
          ))}
        </select>
      </label>
      <button onClick={refresh}>Refresh evidence recommendations</button>
      {steps.map((s, i) => (
        <article key={`${s.kind}-${i}`}>
          <p>
            {s.kind === "repair"
              ? "RECONSTRUCT"
              : s.kind === "due"
                ? "DUE RETRIEVAL"
                : s.kind === "prerequisite"
                  ? "PREREQUISITE CHECK"
                  : "EXPLORATION"}
          </p>
          <h3>{s.title}</h3>
          <p>{s.reason}</p>
          <a href={s.href}>Open this learning step</a>
        </article>
      ))}
      <p>
        Independent human project review, implementation results and longer-term
        retention remain separate gates. Missing evidence is not a failed
        assessment. The pathway does not infer that saved explanations are
        correct.
      </p>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
