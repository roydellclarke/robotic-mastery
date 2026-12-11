"use client";
import { useEffect, useState } from "react";
import { lessons } from "../lib/curriculum";
export default function PracticeProgress({
  onOpen,
}: {
  onOpen: (id: number) => void;
}) {
  const [records, setRecords] = useState<
    { id: number; attempts: number; notes: string; correct: boolean | null }[]
  >([]);
  useEffect(() => {
    const loaded: typeof records = [];
    for (const lesson of lessons) {
      try {
        const raw = localStorage.getItem(`academy-lesson-v1-${lesson.id}`);
        if (!raw) continue;
        const record = JSON.parse(raw);
        if (
          typeof record.notes === "string" &&
          Number.isInteger(record.attempts) &&
          record.attempts >= 0 &&
          (record.notes.trim() || record.attempts)
        )
          loaded.push({
            id: lesson.id,
            attempts: record.attempts,
            notes: record.notes,
            correct:
              record.correct === true
                ? true
                : record.correct === false
                  ? false
                  : null,
          });
      } catch {
        /* Leave unrelated corrupt records untouched. */
      }
    }
    setRecords(loaded);
  }, []);
  return (
    <div className="panel evidence-table">
      <h3>Lesson practice and explanations</h3>
      <p>
        {records.reduce((sum, r) => sum + r.attempts, 0)} practice attempts ·{" "}
        {records.filter((r) => r.notes.trim()).length} lessons with saved
        explanations. These are practice records, not independent mastery
        grades.
      </p>
      {records.length ? (
        <table>
          <thead>
            <tr>
              <th>Lesson</th>
              <th>Attempts</th>
              <th>Latest practice check</th>
              <th>Your notes</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id}>
                <td>
                  <button
                    className="text-button"
                    onClick={() => onOpen(record.id)}
                  >
                    Lesson {record.id}:{" "}
                    {lessons.find((l) => l.id === record.id)!.title}
                  </button>
                </td>
                <td>{record.attempts}</td>
                <td>
                  {record.correct === true
                    ? "Matches reference"
                    : record.correct === false
                      ? "Needs review"
                      : "Not checked"}
                </td>
                <td>{record.notes ? "Saved" : "No notes"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>
          Start with a lesson’s “Your turn” question and write your explanation.
          Both are saved locally and appear here.
        </p>
      )}
    </div>
  );
}
