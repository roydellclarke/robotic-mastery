"use client";
import { useEffect, useState } from "react";
import { ArrowRight, FolderOpen } from "lucide-react";
import { projectGuides } from "../lib/project-guides";
import ProjectEvidence from "./ProjectEvidence";
import {
  emptyProjectPortfolio,
  emptyProjectRecord,
  loadProjectPortfolio,
  projectPortfolioKey,
} from "../lib/project-portfolio";
export default function ProjectWorkbook({
  onOpen,
}: {
  onOpen: (id: number) => void;
}) {
  const [book, setBook] = useState(emptyProjectPortfolio),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    try {
      setBook(loadProjectPortfolio(localStorage.getItem(projectPortfolioKey)));
    } catch {
      setError(
        "Project storage could not be read. Export new work to preserve it.",
      );
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(projectPortfolioKey, JSON.stringify(book));
      } catch {
        setError("Project storage unavailable. Export to preserve your work.");
      }
  }, [ready, book]);
  return (
    <div className="project-workbook">
      <div className="view-banner">
        <FolderOpen />
        <div>
          <h2>Seven project briefs, with evidence to produce</h2>
          <p>
            Use these briefs to build and verify your own implementations. Save
            structured evidence, submit a revision and record a self-check or
            explicitly reported independent review. A hosted project runner and
            automatic semantic grading are not available. ROS work remains
            simulation-only in a separate environment.
          </p>
        </div>
      </div>
      <label>
        Initial review threshold (%)
        <input
          aria-label="Project review threshold"
          type="number"
          min={80}
          max={100}
          step={1}
          value={book.threshold}
          onChange={(e) => {
            const value = e.target.valueAsNumber;
            if (Number.isFinite(value))
              setBook({
                ...book,
                threshold: Math.max(80, Math.min(100, value)),
              });
          }}
        />
      </label>
      <button
        className="outline-button"
        disabled={!ready}
        onClick={() => {
          const url = URL.createObjectURL(
              new Blob([JSON.stringify(book, null, 2)], {
                type: "application/json",
              }),
            ),
            a = document.createElement("a");
          a.href = url;
          a.download = "project-portfolio.json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }}
      >
        Export project portfolio
      </button>
      {error && <p role="alert">{error}</p>}
      {projectGuides.map((project, index) => (
        <details
          className="panel project-guide"
          key={project.title}
          open={index === 0}
        >
          <summary>
            <span className="phase-number">{index + 1}</span>
            <h3>{project.title}</h3>
          </summary>
          <div>
            <p className="course-lead">{project.brief}</p>
            <h4>Build and explain</h4>
            <ol>
              {project.deliverables.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
            <h4>Verification checklist</h4>
            <ul>
              {project.checks.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="course-misconception">
              <h3>Diagnose an unfamiliar fault</h3>
              <p>{project.fault}</p>
            </div>
            <h4>Study the supporting lessons</h4>
            <div className="project-lesson-links">
              {project.lessons.map((id) => (
                <button
                  className="outline-button"
                  onClick={() => onOpen(id)}
                  key={id}
                >
                  Lesson {id}
                  <ArrowRight size={13} />
                </button>
              ))}
            </div>
            <details className="project-evidence-workspace">
              <summary>Evidence workspace and review</summary>
              <ProjectEvidence
                id={index + 1}
                record={book.projects[index + 1] || emptyProjectRecord()}
                threshold={book.threshold}
                onChange={(record) =>
                  setBook({
                    ...book,
                    projects: { ...book.projects, [index + 1]: record },
                  })
                }
              />
            </details>
          </div>
        </details>
      ))}
    </div>
  );
}
