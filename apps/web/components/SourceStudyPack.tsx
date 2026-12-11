"use client";
import { useState } from "react";
import { BookOpen, ExternalLink, Play, FlaskConical } from "lucide-react";
import {
  chapterTwoSources,
  dofChecks,
  constraintRank,
} from "../lib/source-study";
const coordinates = [
  "X translation",
  "Y translation",
  "Z translation",
  "X rotation",
  "Y rotation",
  "Z rotation",
];
export default function SourceStudyPack() {
  const [video, setVideo] = useState(false),
    [locks, setLocks] = useState<boolean[]>([
      false,
      false,
      false,
      false,
      false,
      false,
    ]),
    [duplicate, setDuplicate] = useState(false),
    [answers, setAnswers] = useState<Record<string, string>>({}),
    [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const rows: number[][] = locks.flatMap((locked, index) =>
    locked ? [coordinates.map((_, column) => (index === column ? 1 : 0))] : [],
  );
  if (duplicate) rows.push([2, 0, 0, 0, 0, 0]);
  const rank = constraintRank(rows, 6);
  return (
    <section
      className="source-study-pack"
      id="modern-robotics-study"
      aria-label="Modern Robotics source study"
    >
      <div className="source-pack-heading">
        <BookOpen size={21} />
        <div>
          <h3>Modern Robotics: configuration and degrees of freedom</h3>
          <p>
            Verified reading: five official Chapter 2 video transcripts. The
            supplied page embeds the §2.1 video. Its table of contents links to
            the other lessons.
          </p>
        </div>
      </div>
      <p className="source-scope">
        Source access: Northwestern’s published transcripts were read; video
        audio/frames were not independently reviewed. The notes below are
        concise paraphrases. Calculators and diagnostic questions are original
        academy practice.
      </p>
      <div className="source-sequence">
        {chapterTwoSources.map((source) => (
          <article className="source-capsule" key={source.section}>
            <div className="section-kicker">VIDEO LESSON {source.section}</div>
            <h4>{source.title}</h4>
            <p>{source.brief}</p>
            <a href={source.url} target="_blank" rel="noreferrer">
              Read the official transcript
              <ExternalLink size={13} />
            </a>
          </article>
        ))}
      </div>
      <div className="source-video-actions">
        <a
          className="outline-button"
          href="https://www.youtube.com/watch?v=z29hYlagOYM"
          target="_blank"
          rel="noreferrer"
        >
          Watch the original §2.1 video
          <ExternalLink size={14} />
        </a>
        <button className="outline-button" onClick={() => setVideo(!video)}>
          <Play size={14} />
          {video ? "Close video player" : "Load the original video here"}
        </button>
      </div>
      {video && (
        <iframe
          className="source-video"
          src="https://www.youtube-nocookie.com/embed/z29hYlagOYM"
          title="Modern Robotics Chapter 2.1: Degrees of Freedom of a Rigid Body"
          loading="lazy"
          allowFullScreen
        />
      )}
      <div className="source-original-experiment">
        <h4>
          <FlaskConical size={18} />
          Original experiment: count independent restrictions
        </h4>
        <p>
          Use six local motion coordinates for a free rigid body. Each selected
          lock sets one coordinate variation to zero. The extra X equation is
          2Δx=0. Predict whether it adds an independent restriction before you
          select it.
        </p>
        <div className="motion-locks">
          {coordinates.map((coordinate, index) => (
            <label key={coordinate}>
              <input
                type="checkbox"
                checked={locks[index]}
                onChange={() =>
                  setLocks((previous) =>
                    previous.map((value, k) => (k === index ? !value : value)),
                  )
                }
              />
              {coordinate}
            </label>
          ))}
        </div>
        <label className="redundant-lock">
          <input
            type="checkbox"
            checked={duplicate}
            onChange={(event) => setDuplicate(event.target.checked)}
          />
          Add equation 2Δx=0
        </label>
        <div className="constraint-readout">
          <span>
            Written equations <b>{rows.length}</b>
          </span>
          <span>
            Independent restrictions <b data-testid="constraint-rank">{rank}</b>
          </span>
          <span>
            Remaining local DOF <b data-testid="remaining-dof">{6 - rank}</b>
          </span>
        </div>
        <p className="course-practice-note">
          This is a linear independence experiment in a local pose chart, not a
          general robot mobility solver. It does not subtract nonholonomic
          restrictions from configuration dimension or classify singular
          nonlinear constraints.
        </p>
        <button
          className="outline-button"
          onClick={() => {
            setLocks([false, false, false, false, false, false]);
            setDuplicate(false);
          }}
        >
          Reset restrictions
        </button>
      </div>
      <div className="source-diagnostics">
        <h4>Test the reasoning on unfamiliar cases</h4>
        <p>
          Choose an answer before checking. Explain why the rejected
          alternatives fail; a correct selection alone does not demonstrate
          mastery.
        </p>
        {dofChecks.map((check, index) => (
          <div className="source-question" key={check.id}>
            <h5>
              {index + 1}. {check.question}
            </h5>
            <fieldset>
              <legend className="sr-only">{check.question}</legend>
              {check.options.map((option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name={`dof-${check.id}`}
                    value={option}
                    checked={answers[check.id] === option}
                    onChange={() => {
                      setAnswers((a) => ({ ...a, [check.id]: option }));
                      setRevealed((r) => ({ ...r, [check.id]: false }));
                    }}
                  />
                  {option}
                </label>
              ))}
            </fieldset>
            <button
              className="outline-button"
              disabled={!answers[check.id]}
              onClick={() => setRevealed((r) => ({ ...r, [check.id]: true }))}
            >
              Check reasoning {index + 1}
            </button>
            {revealed[check.id] && (
              <p className="course-feedback" role="status">
                <b>
                  {answers[check.id] === check.answer
                    ? "Correct."
                    : "Reconsider this case."}
                </b>{" "}
                {check.reason}
              </p>
            )}
          </div>
        ))}
      </div>
      <div className="source-transfer">
        <h4>Independent transfer task</h4>
        <p>
          Design a camera mount with exactly two independent rotational freedoms
          and no translational freedom. Draw its axes, specify what is fixed,
          and explain how you know one adjustable direction is not a duplicate
          of the other. Then describe a task that this mount cannot perform.
        </p>
        <p className="course-practice-note">
          Try the questions again from memory tomorrow and next week. Review
          dates are suggestions, not automatically scheduled assessments. Write
          your explanation in the lesson notes below.
        </p>
      </div>
    </section>
  );
}
