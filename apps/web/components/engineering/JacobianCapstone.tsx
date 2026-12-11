"use client";
import { useEffect, useState } from "react";
import {
  capstoneKey,
  capstoneFields,
  capstoneCase,
  gradeCapstone,
  emptyCapstone,
  loadCapstone,
} from "../../lib/jacobian-capstone";
export default function JacobianCapstone() {
  const [book, setBook] = useState(emptyCapstone),
    [ready, setReady] = useState(false),
    [seed, setSeed] = useState(0),
    [answers, setAnswers] = useState<string[]>(Array(11).fill("")),
    [checked, setChecked] = useState<boolean[] | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    const b = loadCapstone(localStorage.getItem(capstoneKey));
    setBook(b);
    setSeed(b.attempts.length);
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(capstoneKey, JSON.stringify(book));
      } catch {
        setError("Storage unavailable; export the capstone evidence.");
      }
  }, [ready, book]);
  const c = capstoneCase(seed);
  return (
    <article aria-label="Independent Jacobian capstone">
      <h3>J12 · Reconstruct the complete chain</h3>
      <p>
        Use a fresh two-revolute planar arm with L₁={c.state.l1.toFixed(1)} m,
        L₂={c.state.l2.toFixed(1)} m, q₁=
        {((c.state.q1 * 180) / Math.PI).toFixed(1)}°, q₂=
        {((c.state.q2 * 180) / Math.PI).toFixed(1)}°. Both axes are +Z. Joint
        rates are [0.5,−0.25] rad/s.
      </p>
      <p>
        Derive the position and all four partial derivatives on paper before
        entering them. Compute velocity, determinant, then independently solve
        Jq̇=v* for desired v*=[{c.desired.map((x) => x.toFixed(6)).join(", ")}]
        m/s. Link lengths vary between cases. Enter numbers to at least three
        decimals; reference values stay hidden until submission.
      </p>
      <div className="capstone-inputs">
        {capstoneFields.map(([name, unit], i) => (
          <label key={name}>
            {name} ({unit})
            <input
              aria-label={`Capstone ${name}`}
              type="number"
              step="any"
              value={answers[i]}
              disabled={!!checked}
              onChange={(e) =>
                setAnswers((a) =>
                  a.map((x, k) => (k === i ? e.target.value : x)),
                )
              }
            />
            {checked && (
              <span>
                {checked[i] ? "Verified" : "Reconstruct"} · reference{" "}
                {c.expected[i].toFixed(5)}
              </span>
            )}
          </label>
        ))}
      </div>
      <button
        disabled={
          !ready ||
          !!checked ||
          answers.some((x) => !x.trim() || !Number.isFinite(Number(x)))
        }
        onClick={() => {
          const values = answers.map(Number),
            result = gradeCapstone(seed, values);
          setChecked(result);
          setBook({
            ...book,
            attempts: [
              ...book.attempts,
              {
                at: Date.now(),
                seed,
                answers: values,
                passed: result.every(Boolean),
              },
            ],
          });
        }}
      >
        Check complete reconstruction
      </button>
      {checked && (
        <p role="status">
          {checked.every(Boolean)
            ? "All eleven numerical relationships verified for this case."
            : "Some relationships need reconstruction. Work from the first failed link before recomputing later results."}{" "}
          This is independent numerical/derivation evidence, not a grade for
          free-form explanation, executed code or delayed retention.
        </p>
      )}
      <button
        onClick={() => {
          setSeed(seed + 1);
          setChecked(null);
          setAnswers(Array(11).fill(""));
        }}
      >
        New arm and posture
      </button>
      <p>
        Next diagnose the straight-arm singularity in J8, report an infeasible
        desired X velocity in J7, and compare analytical with finite
        perturbations in J2.{" "}
        <a href="/?view=mastery">
          Execute your own Jacobian implementation in the isolated Python
          workshop
        </a>{" "}
        when available. Explain the units and physical meaning of each result in
        the saved notes below.
      </p>
      <p>
        {book.attempts.filter((a) => a.passed).length} complete numerical
        reconstructions verified; {book.attempts.length} total attempts. No
        reading or animation credit.
      </p>
      <button
        onClick={() => {
          const url = URL.createObjectURL(
            new Blob([JSON.stringify(book, null, 2)], {
              type: "application/json",
            }),
          );
          const a = document.createElement("a");
          a.href = url;
          a.download = "jacobian-capstone.json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }}
      >
        Export capstone evidence
      </button>
      {error && <p role="alert">{error}</p>}
    </article>
  );
}
