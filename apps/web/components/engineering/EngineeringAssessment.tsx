"use client";
import { useEffect, useState } from "react";
import {
  emptyEngineeringBook,
  loadEngineeringBook,
  engineeringEvidenceKey,
  evidenceQuestionV2,
  type Dimension,
} from "../../lib/engineering-evidence";
import { engineeringLessons } from "../../lib/engineering-lessons";
const dimensions: Dimension[] = [
  "concept",
  "spatial",
  "derivation",
  "numeric",
  "diagnosis",
  "transfer",
];
export default function EngineeringAssessment({ lab }: { lab: string }) {
  const [book, setBook] = useState(emptyEngineeringBook),
    [ready, setReady] = useState(false),
    [dimension, setDimension] = useState<Dimension>("concept"),
    [answer, setAnswer] = useState(""),
    [feedback, setFeedback] = useState(""),
    [submitted, setSubmitted] = useState(false),
    [storageError, setStorageError] = useState("");
  useEffect(() => {
    setBook(loadEngineeringBook(localStorage.getItem(engineeringEvidenceKey)));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(engineeringEvidenceKey, JSON.stringify(book));
      } catch {
        setStorageError(
          "Browser storage is unavailable. Export your evidence to keep it.",
        );
      }
  }, [book, ready]);
  useEffect(() => {
    setAnswer("");
    setFeedback("");
    setSubmitted(false);
  }, [lab, dimension]);
  const attempts = book.attempts.filter(
      (a) => a.lab === lab && a.dimension === dimension,
    ),
    seed = attempts.length,
    task = evidenceQuestionV2(lab, dimension, seed);
  return (
    <article className="engineering-evidence">
      <h3>M · Independent evidence</h3>
      <p>
        Checks distinguish concept recognition, spatial direction, derivation
        selection, numerical calculation, fault diagnosis and changed-case
        transfer. Selected answers are limited evidence, not a graded free-form
        proof. Reading and slider movement earn no mastery. Complete each
        dimension independently.
      </p>
      <label>
        Evidence dimension
        <select
          aria-label="Evidence dimension"
          value={dimension}
          onChange={(e) => setDimension(e.target.value as Dimension)}
        >
          {dimensions.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </label>
      {!submitted && (
        <>
          <p>{task.prompt}</p>
          {task.options ? (
            <fieldset>
              <legend>Choose a response</legend>
              {task.options.map((option, i) => (
                <label key={option}>
                  <input
                    type="radio"
                    name="engineering-answer"
                    value={i}
                    checked={answer === String(i)}
                    onChange={() => setAnswer(String(i))}
                  />
                  {option}
                </label>
              ))}
            </fieldset>
          ) : (
            <input
              aria-label="Engineering numerical answer"
              type="number"
              step="any"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
            />
          )}
        </>
      )}
      <button
        disabled={
          !ready ||
          submitted ||
          !answer.trim() ||
          !Number.isFinite(Number(answer))
        }
        onClick={() => {
          const value = Number(answer),
            passed = Math.abs(value - task.expected) < 0.005;
          setBook({
            ...book,
            attempts: [
              ...book.attempts,
              {
                lab,
                dimension,
                seed,
                answer: value,
                expected: task.expected,
                questionVersion: 2,
                passed,
                at: Date.now(),
              },
            ],
          });
          setSubmitted(true);
          setFeedback(
            `${passed ? "Verified for this case." : "Needs reconstruction."} Reference: ${task.options ? task.options[task.expected] : task.expected.toFixed(5)}. ${dimension === "concept" ? engineeringLessons[lab].check.reason : engineeringLessons[lab].repair}`,
          );
        }}
      >
        Check independent response
      </button>
      {feedback && <p role="status">{feedback}</p>}
      {submitted && (
        <button
          onClick={() => {
            setSubmitted(false);
            setAnswer("");
            setFeedback("");
          }}
        >
          New independent case
        </button>
      )}
      <h4>Explain the physical result</h4>
      <p>
        Describe the frame, signs and units; identify one limiting case and one
        experiment that could disprove an incorrect claim.
      </p>
      <textarea
        aria-label="Engineering explanation"
        rows={4}
        value={book.notes[lab] || ""}
        maxLength={20000}
        onChange={(e) =>
          setBook({ ...book, notes: { ...book.notes, [lab]: e.target.value } })
        }
      />
      <h4>Reconstruct an implementation</h4>
      <p>
        Save your algorithm and independent checks here. Drafts are ungraded and
        never executed on the host.{" "}
        <a href="/?view=mastery">Use the existing Python workshop</a> for
        isolated 2R FK/Jacobian/IK implementation tests when its runner is
        available.
      </p>
      <textarea
        aria-label="Engineering code draft"
        rows={5}
        value={book.drafts[lab] || ""}
        maxLength={16000}
        onChange={(e) =>
          setBook({
            ...book,
            drafts: { ...book.drafts, [lab]: e.target.value },
          })
        }
      />
      <p>
        {dimensions
          .map(
            (d) =>
              `${d}: ${book.attempts.filter((a) => a.lab === lab && a.dimension === d && a.passed).length} verified cases`,
          )
          .join(" · ")}
        . Explanation and code drafts: saved, ungraded.
      </p>
      {storageError && <p role="alert">{storageError}</p>}
      <button
        onClick={() => {
          const url = URL.createObjectURL(
            new Blob([JSON.stringify(book, null, 2)], {
              type: "application/json",
            }),
          );
          const a = document.createElement("a");
          a.href = url;
          a.download = "engineering-evidence.json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }}
      >
        Export engineering evidence
      </button>
    </article>
  );
}
