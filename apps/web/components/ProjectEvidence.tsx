"use client";
import { useState } from "react";
import {
  projectDimensions,
  projectPrompts,
  projectWeights,
  projectReviewSummary,
  type ProjectRecord,
  type ProjectDimension,
} from "../lib/project-portfolio";
export default function ProjectEvidence({
  id,
  record,
  threshold,
  onChange,
}: {
  id: number;
  record: ProjectRecord;
  threshold: number;
  onChange: (record: ProjectRecord) => void;
}) {
  const [reviewer, setReviewer] = useState(""),
    [kind, setKind] = useState<"self" | "independent">("self"),
    [rationale, setRationale] = useState(""),
    [ratings, setRatings] = useState<Record<ProjectDimension, number>>({
      concept: 0,
      spatial: 0,
      derivation: 0,
      implementation: 0,
      diagnosis: 0,
      transfer: 0,
    }),
    [implementation, setImplementation] = useState(false),
    [transfer, setTransfer] = useState(false),
    [status, setStatus] = useState("");
  const summary = projectReviewSummary(record, threshold),
    submitted =
      record.submittedAt !== null &&
      record.submittedRevision === record.draftRevision;
  return (
    <section aria-label={`Project ${id} evidence workspace`}>
      <h4>Build a reviewable project record</h4>
      <p>
        Save artifact references, calculations and actual results in six
        separate dimensions. Text is a draft until reviewed. Nothing here
        executes learner code or awards mastery for reading.
      </p>
      {projectDimensions.map((d) => (
        <label key={d} style={{ display: "block", margin: "12px 0" }}>
          <strong>{d}</strong> · {projectPrompts[d]}
          <textarea
            aria-label={`Project ${id} ${d} evidence`}
            rows={3}
            maxLength={20000}
            value={record.drafts[d] || ""}
            style={{
              display: "block",
              width: "100%",
              padding: 10,
              border: "1px solid #b5cbed",
              borderRadius: 6,
            }}
            onChange={(e) =>
              onChange({
                ...record,
                drafts: { ...record.drafts, [d]: e.target.value },
                draftRevision: record.draftRevision + 1,
                submittedAt: null,
                submittedRevision: null,
              })
            }
          />
        </label>
      ))}
      <p>
        {summary.coverage}/6 evidence fields drafted. This measures
        completeness, not correctness.
      </p>
      <button
        className="outline-button"
        disabled={summary.coverage !== 6 || submitted}
        onClick={() => {
          onChange({
            ...record,
            submittedAt: Date.now(),
            submittedRevision: record.draftRevision,
          });
          setStatus(
            "Checkpoint saved for this revision. Independent review and delayed evidence remain separate.",
          );
        }}
      >
        Submit project checkpoint
      </button>
      <p>
        {submitted
          ? `Current revision submitted ${new Date(record.submittedAt!).toLocaleString()}.`
          : "Submit the current revision before recording a review. Editing evidence invalidates its previous review status while retaining review history."}
      </p>
      <details>
        <summary>Record a self-check or an independent human review</summary>
        <p>
          Reported review only: this local form cannot verify reviewer identity
          or the truth of test results. An independent reviewer must inspect the
          artifacts and reproduce essential relationships. A model answer is not
          an independent human review.
        </p>
        <label>
          Reviewer
          <input
            aria-label={`Project ${id} reviewer`}
            value={reviewer}
            maxLength={120}
            onChange={(e) => setReviewer(e.target.value)}
          />
        </label>
        <label>
          Review source
          <select
            aria-label={`Project ${id} review source`}
            value={kind}
            onChange={(e) => setKind(e.target.value as typeof kind)}
          >
            <option value="self">Learner self-check</option>
            <option value="independent">Independent human reviewer</option>
          </select>
        </label>
        <p>
          Rubric: 0 not observed; 1 reproduced with copied steps; 2 assisted
          reconstruction; 3 independently reconstructed and checked; 4
          independent changed-case transfer with a defensible explanation.
        </p>
        {projectDimensions.map((d) => (
          <label key={d} style={{ display: "block", margin: "8px 0" }}>
            {d} · weight {projectWeights[d] * 100}%
            <select
              aria-label={`Project ${id} ${d} rating`}
              value={ratings[d]}
              onChange={(e) => setRatings({ ...ratings, [d]: +e.target.value })}
            >
              {[0, 1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          <input
            type="checkbox"
            aria-label={`Project ${id} implementation observed`}
            checked={implementation}
            onChange={(e) => setImplementation(e.target.checked)}
          />
          Implementation results were independently reproduced, not only read.
        </label>
        <label>
          <input
            type="checkbox"
            aria-label={`Project ${id} transfer observed`}
            checked={transfer}
            onChange={(e) => setTransfer(e.target.checked)}
          />
          An unfamiliar transfer/recall task was independently observed and
          documented.
        </label>
        <label>
          Review evidence and remediation
          <textarea
            aria-label={`Project ${id} review rationale`}
            rows={4}
            value={rationale}
            maxLength={5000}
            onChange={(e) => setRationale(e.target.value)}
          />
        </label>
        <button
          className="outline-button"
          disabled={!submitted || !reviewer.trim() || !rationale.trim()}
          onClick={() => {
            onChange({
              ...record,
              reviews: [
                ...record.reviews,
                {
                  at: Date.now(),
                  revision: record.draftRevision,
                  reviewer: reviewer.trim(),
                  kind,
                  ratings: { ...ratings },
                  rationale: rationale.trim(),
                  implementationObserved: implementation,
                  transferObserved: transfer,
                },
              ],
            });
            setStatus(
              "Reported review recorded. No automatic mastery was awarded.",
            );
          }}
        >
          Record project review
        </button>
      </details>
      <h4>Evidence gates</h4>
      <p data-testid={`project-${id}-review-status`}>
        {summary.label}
        {summary.score !== null
          ? ` · reported weighted rubric ${summary.score.toFixed(1)}% (threshold ${threshold}%)`
          : ""}
        .
      </p>
      <p>
        Required independently of the score: current evidence, independent
        review, every dimension ≥3/4, reproduced implementation, observed
        transfer and review at least 24 hours after this submitted revision.
        Elapsed time alone does not prove retention; the reviewer must document
        the independent recall task. Self-checks never satisfy independent
        review.
      </p>
      <ul>
        {Object.entries(summary.gates).map(([gate, value]) => (
          <li key={gate}>
            {gate}: {value ? "reported requirement met" : "pending"}
          </li>
        ))}
      </ul>
      {record.reviews.length > 0 && (
        <details>
          <summary>{record.reviews.length} retained reviews</summary>
          {record.reviews.map((r, i) => (
            <p key={i}>
              {new Date(r.at).toLocaleString()} · revision {r.revision} ·{" "}
              {r.kind} · {r.reviewer}: {r.rationale}
            </p>
          ))}
        </details>
      )}
      {status && <p role="status">{status}</p>}
    </section>
  );
}
