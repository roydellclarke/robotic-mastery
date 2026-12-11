"use client";
import { filterVideos } from "../lib/videos";
import AdeptBridge, { adeptContent } from "./AdeptBridge";
import { labLinks } from "../lib/knowledge";
import DeepCourse from "./DeepCourse";
import VelocityPrimer from "./VelocityPrimer";
import SourceStudyPack from "./SourceStudyPack";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  FlaskConical,
  Lightbulb,
  Calculator,
  Code2,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import katex from "katex";
import { lessons, phases } from "../lib/curriculum";
import { lessonOutlines } from "../lib/lesson-outlines";
import { courseMaterials, checkPractice } from "../lib/course";
type PracticeRecord = {
  notes: string;
  attempts: number;
  response: string;
  correct: boolean | null;
};
const empty: PracticeRecord = {
  notes: "",
  attempts: 0,
  response: "",
  correct: null,
};
export default function CourseLesson({
  id,
  onOpen,
  onLab,
  onVideos,
}: {
  id: number;
  onOpen: (id: number) => void;
  onLab: () => void;
  onVideos: (id?: number) => void;
}) {
  const lesson = lessons.find((l) => l.id === id)!;
  const material = courseMaterials[id],
    outline = lessonOutlines[id];
  const [record, setRecord] = useState<PracticeRecord>(empty),
    [response, setResponse] = useState(""),
    [feedback, setFeedback] = useState(""),
    [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState("");
  const storageKey = `academy-lesson-v1-${id}`;
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const value = JSON.parse(saved);
        if (
          typeof value.notes === "string" &&
          Number.isInteger(value.attempts) &&
          value.attempts >= 0
        ) {
          setRecord({ ...empty, ...value });
          setResponse(typeof value.response === "string" ? value.response : "");
        }
      }
    } catch {
      setStorageError(
        "Saved notes could not be loaded. You can still read and practise.",
      );
    }
    setReady(true);
  }, [storageKey]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(record));
    } catch {
      setStorageError(
        "Browser storage is unavailable. Copy your notes before leaving.",
      );
    }
  }, [storageKey, record, ready]);
  function check() {
    const correct = checkPractice(id, response);
    if (correct === null) {
      setFeedback(
        material.practice.unit === "choice"
          ? "Choose an answer before checking."
          : "Enter a finite number using the stated units; omit the unit from the answer box.",
      );
      return;
    }
    setRecord((r) => ({ ...r, attempts: r.attempts + 1, response, correct }));
    setFeedback(
      correct
        ? "Your answer matches the reference result. Explain the steps in your own words, then try changing the example."
        : "This differs from the reference result. Recheck units, signs and the relevant derivation, then try again or open the solution.",
    );
  }
  return (
    <article className="panel course-lesson" aria-label="Course materials">
      {[19, 21, 24, 26, 27, 28, 29].includes(id) && (
        <a className="outline-button" href="/?view=mastery">
          Explore this topic in the interactive mastery workshop →
        </a>
      )}
      <div className="course-edition">
        <BookOpen size={16} />
        <span>CORE LESSON MATERIALS · FIRST EDITION</span>
      </div>
      <p className="outline-phase">
        PHASE {lesson.phase + 1} · LESSON {id}
      </p>
      <h2>{lesson.title}</h2>
      <p className="course-goal">{outline.objective}</p>
      {[1, 3, 8, 9].includes(id) && (
        <p>
          <a
            className="outline-button"
            href={`/?view=spatial&lab=${({ 1: "coordinates", 3: "handedness", 8: "pose", 9: "frame-change" } as Record<number, string>)[id]}`}
          >
            Open the dedicated spatial experiment →
          </a>
        </p>
      )}
      {[4, 5, 10, 14].includes(id) && (
        <p>
          <a
            className="outline-button"
            href={`/?view=spatial&lab=${({ 4: "linear", 5: "orthogonality", 10: "rotation", 14: "translation" } as Record<number, string>)[id]}`}
          >
            Manipulate the matrix in a dedicated 3D laboratory →
          </a>
        </p>
      )}
      {[11, 13, 33].includes(id) && (
        <p>
          <a
            className="outline-button"
            href={`/?view=spatial&lab=${({ 11: "euler-order", 13: "quaternion", 33: "slerp" } as Record<number, string>)[id]}`}
          >
            Explore orientations in the spatial laboratory →
          </a>
        </p>
      )}
      <nav className="course-contents" aria-label="Lesson sections">
        {id === 7 && <a href="#modern-robotics-study">Video study guide</a>}
        <a href="#adept-analogy">Analogy</a>
        <a href="#adept-diagram">Diagram</a>
        <a href="#worked-example">Example</a>
        <a href="#physical-idea">Plain English</a>
        <a href="#derivation">Technical</a>
        <a href="#practice">Practice</a>
        <a href="#python-reference">Python</a>
      </nav>
      {id === 23 ? (
        <VelocityPrimer />
      ) : (
        <>
          <AdeptBridge id={id} />
          <DeepCourse key={id} id={id} />
          <section id="worked-example" className="course-section">
            <span className="adept-letter">E · Example</span>
            <h3>A worked example</h3>
            <p className="course-problem">{material.example.problem}</p>
            <ol>
              {material.example.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div className="course-result">
              <CheckCircle2 size={18} />
              <p>{material.example.result}</p>
            </div>
          </section>
          <section id="physical-idea" className="course-section">
            <span className="adept-letter">P · Plain English</span>
            <div className="course-section-label">
              <Lightbulb size={18} />
              <h3>Explain it in plain English</h3>
            </div>
            <p className="course-lead">{material.why}</p>
            <p>{adeptContent[id].plain}</p>
          </section>
          <section id="derivation" className="course-section">
            <span className="adept-letter">T · Technical explanation</span>
            <div className="course-section-label">
              <Calculator size={18} />
              <h3>Build the relationship, step by step</h3>
            </div>
            {material.explanation.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <div
              className="course-equation"
              dangerouslySetInnerHTML={{
                __html: katex.renderToString(material.equation, {
                  displayMode: true,
                  throwOnError: false,
                  trust: false,
                }),
              }}
            />
            <p className="course-symbols">
              <b>Symbols, units and conventions:</b> {material.symbols}
            </p>
            <ol>
              {material.derivation.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>
        </>
      )}
      {id === 7 && <SourceStudyPack />}
      <aside className="course-misconception">
        <h3>A common trap</h3>
        <p>{material.misconception}</p>
      </aside>
      <section id="practice" className="course-section">
        <h3>Your turn: calculate or reason independently</h3>
        <p>{material.practice.prompt}</p>
        <form
          className="course-answer"
          onSubmit={(event) => {
            event.preventDefault();
            check();
          }}
        >
          <label htmlFor={`practice-answer-${id}`}>
            Your answer{" "}
            {material.practice.unit && material.practice.unit !== "choice"
              ? `(${material.practice.unit})`
              : ""}
          </label>
          <div>
            {material.practice.choices ? (
              <select
                id={`practice-answer-${id}`}
                value={response}
                onChange={(e) => setResponse(e.target.value)}
              >
                <option value="">Select an answer</option>
                {material.practice.choices.map((choice) => (
                  <option key={choice}>{choice}</option>
                ))}
              </select>
            ) : (
              <input
                id={`practice-answer-${id}`}
                type="text"
                inputMode="decimal"
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                placeholder="Calculate before checking"
              />
            )}
            <button className="primary-button" type="submit">
              Check answer
              <ArrowRight size={15} />
            </button>
          </div>
        </form>
        {feedback && (
          <p className="course-feedback" role="status">
            {feedback}
          </p>
        )}
        <details className="course-solution">
          <summary>Show the worked solution</summary>
          <ol>
            {material.practice.solution.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p>
            <b>Reference answer:</b> {material.practice.answer}{" "}
            {material.practice.unit === "choice" ? "" : material.practice.unit}
          </p>
        </details>
        <p className="course-practice-note">
          {record.attempts} practice attempts saved in this browser. Practice
          checks support learning; independent mastery and delayed retention are
          not assessed here.
        </p>
      </section>
      <section className="course-section">
        <h3>Explain it without the formula</h3>
        <p>{outline.question}</p>
        <label className="course-notes-label" htmlFor={`notes-${id}`}>
          Your explanation, uncertainties and next experiment
        </label>
        <textarea
          id={`notes-${id}`}
          value={record.notes}
          onChange={(e) => setRecord((r) => ({ ...r, notes: e.target.value }))}
          placeholder="Explain the cause, state your assumptions, and describe how you would check your answer."
        />
        <p className="course-practice-note">
          {storageError ||
            "Notes save automatically in this browser. Reading or taking notes does not award mastery."}
        </p>
      </section>
      <section id="python-reference" className="course-section">
        <div className="course-section-label">
          <Code2 size={18} />
          <h3>Connect the reasoning to code</h3>
        </div>
        <p>
          Before reading the reference, write the inputs, expected output and
          calculation steps yourself. Compare your implementation with the
          example below, then change one input and predict the result.
        </p>
        <pre>
          <code>
            {material.python.split("\n").map((line, index) => (
              <span
                className={line.trim().startsWith("#") ? "code-comment" : ""}
                key={index}
              >
                {line}
                {"\n"}
              </span>
            ))}
          </code>
        </pre>
        <p className="course-practice-note">
          Reference code is displayed for study. Browser code execution remains
          unavailable. ROS commands require the separate simulation environment
          described in the lesson.
        </p>
      </section>
      <section
        className="course-section course-video-links"
        id="related-videos"
      >
        <h3>Related robotics videos</h3>
        <p>
          Videos are optional references. Learn the concept through the ADEPT
          sequence above first, then use a video for another perspective and
          reconstruct the calculation independently.
        </p>
        {filterVideos({ lessonId: id, kind: "video" })
          .slice(0, 3)
          .map((video) => (
            <a
              className="course-reference"
              href={video.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              key={video.id}
            >
              {video.title}
              <ExternalLink size={14} />
            </a>
          ))}
        <div>
          <button className="outline-button" onClick={() => onVideos(id)}>
            Browse videos for this lesson
            <ArrowRight size={14} />
          </button>
          <button className="outline-button" onClick={() => onVideos()}>
            Browse all robotics videos
            <ArrowRight size={14} />
          </button>
        </div>
      </section>
      <section className="course-section">
        <h3>Further study and provenance</h3>
        <p>
          Original academy explanations and worked examples. Use the reference
          below to study the underlying theory and compare conventions.
        </p>
        {material.references.map((ref) => (
          <a
            className="course-reference"
            href={ref.url}
            target="_blank"
            rel="noreferrer"
            key={ref.url}
          >
            {ref.label}
            <ExternalLink size={14} />
          </a>
        ))}
      </section>
      <div className="outline-prerequisites">
        <h3>Review the prerequisites</h3>
        {lesson.prerequisites.length ? (
          lesson.prerequisites.map((prerequisite) => {
            const item = lessons.find((l) => l.id === prerequisite)!;
            return (
              <button key={item.id} onClick={() => onOpen(item.id)}>
                Lesson {item.id}: {item.title}
                <ArrowRight size={15} />
              </button>
            );
          })
        ) : (
          <p>No earlier lesson is required.</p>
        )}
        <small>
          Suggested prerequisites are visible; progression is not automatically
          gated.
        </small>
      </div>
      <div className="available-labs">
        <h3>
          <FlaskConical size={17} />
          {lesson.available
            ? "Try this lesson’s interactive laboratory"
            : "Apply the lesson"}
        </h3>
        {lesson.available ? (
          <>
            <p>
              Predict what will change, then open the matching laboratory to
              test your reasoning.
            </p>
            <button className="primary-button" onClick={onLab}>
              Open matching laboratory
              <ArrowRight size={15} />
            </button>
          </>
        ) : (
          <>
            <p>{outline.experiment}</p>
            <p className="course-practice-note">
              {labLinks(id).length
                ? "Use the topic-specific experiments below alongside this lesson’s worked reasoning."
                : "Use the worked example, independent practice and implementation exercise to reconstruct this relationship."}
            </p>
          </>
        )}
        <div className="knowledge-links">
          {labLinks(id).map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </div>
      </div>
      <div className="outline-navigation">
        <button disabled={id === 1} onClick={() => onOpen(id - 1)}>
          ← Previous lesson
        </button>
        <span>{phases[lesson.phase].name}</span>
        <button disabled={id === 50} onClick={() => onOpen(id + 1)}>
          Next lesson →
        </button>
      </div>
    </article>
  );
}
