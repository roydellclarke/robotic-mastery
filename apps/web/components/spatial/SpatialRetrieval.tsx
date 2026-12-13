"use client";
import { useEffect, useState } from "react";
import {
  retrievalIds,
  retrievalKey,
  emptyRetrieval,
  loadRetrieval,
  retrievalCase,
  retrievalSchedule,
  recordRetrieval,
  type RetrievalLab,
} from "../../lib/spatial-retrieval";
export default function SpatialRetrieval() {
  const [book, setBook] = useState(emptyRetrieval),
    [ready, setReady] = useState(false),
    [now, setNow] = useState(0);
  const [lab, setLab] = useState<RetrievalLab>("coordinates"),
    [answer, setAnswer] = useState(""),
    [feedback, setFeedback] = useState(""),
    [submitted, setSubmitted] = useState(false);
  useEffect(() => {
    const concept = new URLSearchParams(window.location.search).get("concept");
    const requested = retrievalIds.find((id) => id === concept);
    if (requested) setLab(requested);
    setBook(loadRetrieval(localStorage.getItem(retrievalKey)));
    setNow(Date.now());
    setReady(true);
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(retrievalKey, JSON.stringify(book));
  }, [ready, book]);
  const seed = book.attempts.filter((a) => a.lab === lab).length,
    task = retrievalCase(lab, seed),
    schedule = retrievalSchedule(book, lab, now);
  function choose(id: RetrievalLab) {
    setLab(id);
    setAnswer("");
    setFeedback("");
    setSubmitted(false);
  }
  return (
    <section
      className="spatial-academy spatial-retrieval"
      aria-label="Spatial delayed retrieval"
    >
      <h2>Remember it after a delay</h2>
      <p>
        Reconstruct a spatial result without looking at a worked solution. Your
        first correct answer establishes a baseline. A later answer counts as
        delayed numerical recall only after the scheduled time: initially 24
        hours, then 3, 7, 14 and 30 days after successful reviews. A failed due
        review returns to a one-day interval.
      </p>
      <p>
        Early practice stays in your history but cannot advance the schedule.
        Numerical recall is one kind of evidence; it does not grade your
        derivation, code, explanation or complete spatial mastery.
      </p>
      {!ready ? (
        <p>Loading retrieval history…</p>
      ) : (
        <>
          <label>
            Spatial concept
            <select
              aria-label="Retrieval concept"
              value={lab}
              onChange={(e) => choose(e.target.value as RetrievalLab)}
            >
              {retrievalIds.map((id, i) => (
                <option key={id} value={id}>
                  {i + 1} · {id.replaceAll("-", " ")}
                </option>
              ))}
            </select>
          </label>
          <article>
            <h3>{lab.replaceAll("-", " ")}</h3>
            <p data-testid="retrieval-schedule">
              {schedule.baseline === null
                ? "Baseline needed"
                : schedule.ready
                  ? "Delayed review due"
                  : `Next delayed review: ${new Date(schedule.due!).toLocaleString()}`}{" "}
              · {schedule.delayedPasses} delayed numerical passes · current
              streak {schedule.streak}.
            </p>
            {!submitted && (
              <>
                <p>{task.prompt}</p>
                <label>
                  Your numerical answer
                  <input
                    aria-label="Retrieval answer"
                    type="number"
                    step="any"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                  />
                </label>
              </>
            )}
            <button
              disabled={
                submitted || !answer.trim() || !Number.isFinite(Number(answer))
              }
              onClick={() => {
                const at = Date.now(),
                  before = retrievalSchedule(book, lab, at),
                  result = recordRetrieval(book, lab, seed, Number(answer), at);
                setBook(result.book);
                setNow(at);
                setSubmitted(true);
                setFeedback(
                  `${result.attempt.passed ? "Correct." : "Needs review."} Reference result: ${result.attempt.expected.toFixed(4)}. ${before.baseline === null ? (result.attempt.passed ? "Baseline established; delayed recall is not yet demonstrated." : "No baseline established. Reconstruct the relationship before retrying.") : before.ready ? (result.attempt.passed ? "Due delayed numerical recall recorded." : "Due recall failed; review the linked lesson and try again after one day.") : "Early practice recorded; no delayed recall credit or schedule change."}`,
                );
              }}
            >
              Check retrieval
            </button>
            {feedback && <p role="status">{feedback}</p>}
            {submitted && (
              <button onClick={() => choose(lab)}>Try another case</button>
            )}
            <p>
              <a href={`/?view=spatial&lab=${lab}`}>
                Rebuild the idea in its laboratory
              </a>
              . Reviewing a solution is useful remediation; it is not an
              independent recall pass.
            </p>
          </article>
          <details>
            <summary>History for this concept ({seed})</summary>
            {book.attempts
              .filter((a) => a.lab === lab)
              .slice()
              .reverse()
              .map((a, i) => (
                <p key={i}>
                  {new Date(a.at).toLocaleString()} ·{" "}
                  {a.passed ? "Correct" : "Needs review"} · answer {a.answer};
                  reference {a.expected.toFixed(4)} · case {a.seed + 1}
                </p>
              ))}
          </details>
          <button
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob([JSON.stringify(book, null, 2)], {
                  type: "application/json",
                }),
              );
              const a = document.createElement("a");
              a.href = url;
              a.download = "spatial-retrieval.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Export retrieval evidence
          </button>
        </>
      )}
    </section>
  );
}
