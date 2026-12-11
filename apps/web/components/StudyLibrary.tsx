"use client";
import { BookOpen, ArrowRight, Code2, Target, RotateCcw } from "lucide-react";
import { lessons, phases } from "../lib/curriculum";
import { courseMaterials } from "../lib/course";
import { lessonOutlines } from "../lib/lesson-outlines";
export default function StudyLibrary({
  mode,
  onOpen,
}: {
  mode: "python" | "practice" | "review";
  onOpen: (id: number, section: string) => void;
}) {
  const Icon =
    mode === "python" ? Code2 : mode === "practice" ? Target : RotateCcw;
  return (
    <div className="study-library">
      <div className="view-banner">
        <Icon />
        <div>
          <h2>
            {mode === "python"
              ? "Robotics programming workbook"
              : mode === "practice"
                ? "Practice and explained solutions"
                : "Retrieval and self-explanation"}
          </h2>
          <p>
            {mode === "python"
              ? "50 reference exercises connect numerical reasoning to code. Derive the result first, implement it independently, then compare."
              : mode === "practice"
                ? "Every core lesson has a practice problem, feedback and a worked solution. These are learning checks; independent mastery assessment is still pending."
                : "Try answering from memory before opening the comparison explanation. Revisit a lesson if you cannot explain the cause, units or assumptions."}
          </p>
        </div>
      </div>
      {phases.map((phase, index) => (
        <details
          className="panel study-phase"
          key={phase.name}
          open={index === 0}
        >
          <summary>
            <span className="phase-number">{index + 1}</span>
            <b>{phase.name}</b>
            <span>{phase.titles.length} activities</span>
          </summary>
          {lessons
            .filter((l) => l.phase === index)
            .map((lesson) => {
              const material = courseMaterials[lesson.id];
              return (
                <article className="study-card" key={lesson.id}>
                  <div className="section-kicker">LESSON {lesson.id}</div>
                  <h3>{lesson.title}</h3>
                  <p>
                    {mode === "python"
                      ? material.why
                      : mode === "practice"
                        ? material.practice.prompt
                        : lessonOutlines[lesson.id].question}
                  </p>
                  {mode === "python" && (
                    <details className="study-reference">
                      <summary>Preview reference code</summary>
                      <pre>
                        <code>{material.python}</code>
                      </pre>
                      <p>
                        Study text only. Execution requires your own suitable
                        environment; ROS examples require ROS 2.
                      </p>
                    </details>
                  )}
                  {mode === "review" && (
                    <details className="study-reference">
                      <summary>Compare your explanation</summary>
                      <p>{material.explanation[0]}</p>
                      <p>{material.misconception}</p>
                    </details>
                  )}
                  <button
                    className="outline-button"
                    onClick={() =>
                      onOpen(
                        lesson.id,
                        mode === "python"
                          ? "python-reference"
                          : mode === "practice"
                            ? "practice"
                            : "physical-idea",
                      )
                    }
                  >
                    <BookOpen size={14} />
                    {mode === "python"
                      ? "Open coding walkthrough"
                      : mode === "practice"
                        ? "Work this problem"
                        : "Review the lesson"}
                    <ArrowRight size={14} />
                  </button>
                </article>
              );
            })}
        </details>
      ))}
    </div>
  );
}
