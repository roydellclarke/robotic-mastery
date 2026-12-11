import { ArrowRight, FolderOpen } from "lucide-react";
import { projectGuides } from "../lib/project-guides";
export default function ProjectWorkbook({
  onOpen,
}: {
  onOpen: (id: number) => void;
}) {
  return (
    <div className="project-workbook">
      <div className="view-banner">
        <FolderOpen />
        <div>
          <h2>Seven project briefs, with evidence to produce</h2>
          <p>
            Use these briefs to build and verify your own implementations.
            Submission grading and a hosted project runner are not available.
            ROS work remains simulation-only in a separate environment.
          </p>
        </div>
      </div>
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
          </div>
        </details>
      ))}
    </div>
  );
}
