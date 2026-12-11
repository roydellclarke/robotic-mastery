"use client";
import { useEffect, useState } from "react";
import { loadCapstone, capstoneKey } from "../lib/jacobian-capstone";
import { deepCourse } from "../lib/deep-course";
import { lessons, phases } from "../lib/curriculum";
import { courseMaterials, checkPractice } from "../lib/course";
import {
  knowledgeKey,
  emptyKnowledge,
  loadKnowledge,
  knowledgeEdges,
  labLinks,
  comparisons,
  emptySources,
  conceptEvidence,
  type EvidenceSources,
} from "../lib/knowledge";
import {
  loadEngineeringBook,
  engineeringEvidenceKey,
} from "../lib/engineering-evidence";
import { loadPortfolio } from "../lib/mastery";
import { loadRetrieval, retrievalKey } from "../lib/spatial-retrieval";
import { loadSpatialNotebook, spatialStorageKey } from "../lib/spatial";
import { loadTransformNotebook, transformStorageKey } from "../lib/transforms";
import {
  loadAdvancedNotebook,
  advancedStorageKey,
} from "../lib/advanced-spatial";
export default function KnowledgeExplorer() {
  const [book, setBook] = useState(emptyKnowledge),
    [sources, setSources] = useState<EvidenceSources>(emptySources),
    [ready, setReady] = useState(false),
    [mode, setMode] = useState("Insights handbook"),
    [search, setSearch] = useState(""),
    [phase, setPhase] = useState("all"),
    [only, setOnly] = useState(false),
    [id, setId] = useState(24),
    [response, setResponse] = useState(""),
    [feedback, setFeedback] = useState(""),
    [now, setNow] = useState(0),
    [storageError, setStorageError] = useState(""),
    [scale, setScale] = useState(1);
  useEffect(() => {
    const tool = new URLSearchParams(location.search).get("tool");
    if (tool === "evidence") setMode("Competency evidence");
    if (tool === "graph") setMode("Dependency graph");
    setBook(loadKnowledge(localStorage.getItem(knowledgeKey)));
    setSources({
      capstone: loadCapstone(localStorage.getItem(capstoneKey)),
      engineering: loadEngineeringBook(
        localStorage.getItem(engineeringEvidenceKey),
      ),
      workshop: loadPortfolio(localStorage.getItem("academy-mastery-v1")),
      retrieval: loadRetrieval(localStorage.getItem(retrievalKey)),
      spatial: loadSpatialNotebook(localStorage.getItem(spatialStorageKey)),
      transforms: loadTransformNotebook(
        localStorage.getItem(transformStorageKey),
      ),
      advanced: loadAdvancedNotebook(localStorage.getItem(advancedStorageKey)),
    });
    setNow(Date.now());
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(knowledgeKey, JSON.stringify(book));
      } catch {
        setStorageError(
          "Storage is unavailable. Export the handbook to keep your notes.",
        );
      }
  }, [book, ready]);
  const lesson = lessons[id - 1],
    material = courseMaterials[id],
    before = knowledgeEdges.filter((e) => e.to === id),
    after = knowledgeEdges.filter((e) => e.from === id),
    proof = conceptEvidence(id, sources, now),
    filtered = lessons.filter(
      (l) =>
        (phase === "all" || l.phase === +phase) &&
        (!only || book.bookmarks.includes(l.id)) &&
        `${l.title} ${courseMaterials[l.id].why} ${courseMaterials[l.id].misconception} ${book.notes[l.id] || ""}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    );
  function select(value: number) {
    setId(value);
    setResponse("");
    setFeedback("");
  }
  function exportBook() {
    const text =
      "# Robotics Mastery Academy — personal study handbook\n\n" +
      lessons
        .map((l) => {
          const m = courseMaterials[l.id];
          return `## ${l.id}. ${l.title}\n\n${m.why}\n\n${m.explanation.join("\n\n")}\n\nEquation: ${m.equation}\n\n${m.symbols}\n\nDerivation:\n${m.derivation.map((x, i) => `${i + 1}. ${x}`).join("\n")}\n\nWorked example: ${m.example.problem}\n${m.example.steps.join("\n")}\n${m.example.result}\n\nMisconception check: ${m.misconception}\n\nFirst-principles reconstruction:\n${deepCourse[l.id]?.bridges.join("\n\n") || ""}\n\nExpanded worked reasoning:\n${deepCourse[l.id]?.worked.join("\n\n") || ""}\n\nLimits:\n${deepCourse[l.id]?.limits.join("\n\n") || ""}\n\nMy notes: ${book.notes[l.id] || "(none)"}\n\nPrerequisites: ${knowledgeEdges
            .filter((e) => e.to === l.id)
            .map((e) => `${e.from}: ${e.reason}`)
            .join("; ")}\n\nLabs: ${labLinks(l.id)
            .map((x) => `${x.label}: http://127.0.0.1:3100${x.href}`)
            .join(
              "; ",
            )}\n\nReferences: ${m.references.map((r) => `${r.label}: ${r.url}`).join("; ")}\n`;
        })
        .join("\n") +
      "\n## Concept comparisons\n\n" +
      comparisons.map((c) => `${c.title}: ${c.difference}`).join("\n\n");
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/markdown" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "robotics-study-handbook.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const nodes = [
      ...before.map((e, i) => ({ id: e.from, x: 20, y: 30 + i * 64 })),
      { id, x: 295, y: 150 },
      ...after.map((e, i) => ({ id: e.to, x: 570, y: 30 + i * 64 })),
    ],
    height = Math.max(350, Math.max(before.length, after.length) * 64 + 60);
  return (
    <section
      className="knowledge-explorer"
      aria-label="Insights and dependency graph"
    >
      <h2>Fundamental insights and concept connections</h2>
      <p>
        Connect the claim to its derivation, numerical example, experiment and
        your independent evidence. Bookmarks and notes are study tools; they do
        not award mastery.
      </p>
      <nav className="spatial-tabs" aria-label="Knowledge tools">
        {["Insights handbook", "Dependency graph", "Competency evidence"].map(
          (x) => (
            <button
              key={x}
              className={mode === x ? "active" : ""}
              onClick={() => setMode(x)}
            >
              {x}
            </button>
          ),
        )}
      </nav>
      <div className="knowledge-filters">
        <label>
          Search concepts
          <input
            aria-label="Search insights"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Try sensitivity, torque, quaternion…"
          />
        </label>
        <label>
          Topic
          <select
            aria-label="Insight topic"
            value={phase}
            onChange={(e) => setPhase(e.target.value)}
          >
            <option value="all">All topics</option>
            {phases.map((p, i) => (
              <option key={p.name} value={i}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={only}
            onChange={(e) => setOnly(e.target.checked)}
          />
          Bookmarks only
        </label>
      </div>
      <label>
        Select a concept
        <select
          aria-label="Knowledge concept"
          value={id}
          onChange={(e) => select(+e.target.value)}
        >
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.id}. {l.title}
            </option>
          ))}
        </select>
      </label>
      <div className="knowledge-grid">
        <aside aria-label="Matching insights">
          <p>{filtered.length} matching concepts</p>
          {filtered.map((l) => (
            <button
              key={l.id}
              aria-pressed={l.id === id}
              onClick={() => select(l.id)}
            >
              {l.id}. {l.title}
            </button>
          ))}
        </aside>
        <div>
          {mode === "Dependency graph" && (
            <article>
              <h3>Why these concepts connect</h3>
              <p>
                Select a node or use the concept selector. Left: prerequisites.
                Centre: selected concept. Right: direct dependents. The graph
                follows conceptual dependencies rather than lesson numbering.
              </p>
              <div className="knowledge-graph">
                <svg
                  viewBox={`0 0 820 ${height}`}
                  role="img"
                  aria-label={`Prerequisites and dependents of ${lesson.title}`}
                  style={{ height: Math.min(520, height) * scale }}
                >
                  {nodes
                    .filter((n) => n.id !== id)
                    .map((n) => (
                      <line
                        key={`edge-${n.id}`}
                        x1={n.x < 295 ? n.x + 230 : 525}
                        y1={n.x < 295 ? n.y + 22 : 172}
                        x2={n.x < 295 ? 295 : n.x}
                        y2={n.x < 295 ? 172 : n.y + 22}
                        stroke="#9bb5dc"
                        strokeWidth="2"
                      />
                    ))}
                  {nodes.map((n) => (
                    <g
                      key={n.id}
                      role="button"
                      aria-label={`Select concept ${n.id}: ${lessons[n.id - 1].title}`}
                      tabIndex={0}
                      onClick={() => select(n.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          select(n.id);
                        }
                      }}
                    >
                      <rect
                        x={n.x}
                        y={n.y}
                        width="230"
                        height="46"
                        rx="7"
                        fill={n.id === id ? "#285ed0" : "#eef4ff"}
                        stroke="#a6bee4"
                      />
                      <text
                        x={n.x + 8}
                        y={n.y + 19}
                        fontSize="12"
                        fill={n.id === id ? "white" : "#20314f"}
                      >
                        {`${n.id}. ${lessons[n.id - 1].title}`.slice(0, 33)}
                      </text>
                      <text
                        x={n.x + 8}
                        y={n.y + 35}
                        fontSize="11"
                        fill={n.id === id ? "white" : "#20314f"}
                      >
                        {`${n.id}. ${lessons[n.id - 1].title}`.slice(33, 65)}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
              <label>
                Graph display size
                <input
                  aria-label="Graph display size"
                  type="range"
                  min=".6"
                  max="1.5"
                  step=".1"
                  value={scale}
                  onChange={(e) => setScale(+e.target.value)}
                />
              </label>
              <h4>Prerequisite connections</h4>
              {before.length ? (
                before.map((e) => (
                  <p key={e.from}>
                    <button onClick={() => select(e.from)}>
                      {lessons[e.from - 1].title}
                    </button>{" "}
                    → {lesson.title}: {e.reason}
                  </p>
                ))
              ) : (
                <p>
                  This is a starting concept with no required predecessor in
                  this graph.
                </p>
              )}
              <h4>Downstream connections</h4>
              {after.map((e) => (
                <p key={e.to}>
                  {lesson.title} →{" "}
                  <button onClick={() => select(e.to)}>
                    {lessons[e.to - 1].title}
                  </button>
                  : {e.reason}
                </p>
              ))}
            </article>
          )}
          <article>
            <h3>
              {lesson.id}. {lesson.title}
            </h3>
            <button
              aria-pressed={book.bookmarks.includes(id)}
              onClick={() =>
                setBook({
                  ...book,
                  bookmarks: book.bookmarks.includes(id)
                    ? book.bookmarks.filter((x) => x !== id)
                    : [...book.bookmarks, id],
                })
              }
            >
              {book.bookmarks.includes(id)
                ? "Remove insight bookmark"
                : "Bookmark insight"}
            </button>
            <h4>Engineering relevance</h4>
            <p>{material.why}</p>
            <p>
              <strong>Takeaway:</strong> {material.explanation.at(-1)}
            </p>
            <details open={mode === "Insights handbook"}>
              <summary>Derivation and worked evidence</summary>
              <p>{material.symbols}</p>
              <code>{material.equation}</code>
              <ol>
                {material.derivation.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ol>
              <p>{material.example.problem}</p>
              <ol>
                {material.example.steps.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ol>
              <p>{material.example.result}</p>
            </details>
            <p>
              <strong>Misconception warning:</strong> {material.misconception}
            </p>
            <p>
              <a href={`/?lesson=${id}`}>
                Open complete course material and derivation
              </a>
            </p>
            <div className="knowledge-links">
              {labLinks(id).map((x) => (
                <a key={x.href} href={x.href}>
                  {x.label}
                </a>
              ))}
            </div>
            {labLinks(id).length === 0 && (
              <p>
                This concept currently has course practice and a worked example.
                A dedicated live experiment is not yet available.
              </p>
            )}
            <h4>Compare related ideas</h4>
            {comparisons
              .filter((c) => c.a === id || c.b === id)
              .map((c) => (
                <p key={c.title}>
                  <strong>{c.title}:</strong> {c.difference}{" "}
                  <button onClick={() => select(c.a === id ? c.b : c.a)}>
                    Inspect the other concept
                  </button>
                </p>
              ))}
            <label>
              Personal insight notes
              <textarea
                aria-label="Personal insight notes"
                rows={4}
                value={book.notes[id] || ""}
                maxLength={20000}
                onChange={(e) =>
                  setBook({
                    ...book,
                    notes: { ...book.notes, [id]: e.target.value },
                  })
                }
              />
            </label>
            <details>
              <summary>Retrieve before opening the solution</summary>
              <p>{material.practice.prompt}</p>
              {material.practice.choices ? (
                <select
                  aria-label="Insight retrieval response"
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                >
                  <option value="">Choose…</option>
                  {material.practice.choices.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              ) : (
                <input
                  aria-label="Insight retrieval response"
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  placeholder={material.practice.unit}
                />
              )}
              <button
                onClick={() => {
                  const pass = checkPractice(id, response);
                  setFeedback(
                    pass === null
                      ? "Enter a valid response."
                      : pass
                        ? "Matches this reference. This same-session practice is not delayed-retention evidence."
                        : "Needs review. Reconstruct the example and compare units before retrying.",
                  );
                }}
              >
                Check insight recall
              </button>
              {feedback && <p role="status">{feedback}</p>}
              <details>
                <summary>Reference reasoning</summary>
                {material.practice.solution.map((x, i) => (
                  <p key={i}>{x}</p>
                ))}
              </details>
            </details>
          </article>
          {(mode === "Competency evidence" || mode === "Dependency graph") && (
            <article>
              <h3>Evidence for this concept</h3>
              <p>
                Evidence remains separated by what was checked. No overall
                mastery is inferred from readings, slider movement or saved
                drafts.
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Dimension</th>
                    <th>Verified cases</th>
                    <th>Next step</th>
                  </tr>
                </thead>
                <tbody>
                  {proof.dimensions.map((r) => (
                    <tr key={r.dimension}>
                      <td>{r.dimension}</td>
                      <td>{r.verified}</td>
                      <td>
                        {r.needsReview
                          ? "Reassess after remediation"
                          : r.verified
                            ? "Test an unfamiliar case"
                            : "Independent check pending"}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td>Spatial formative checks</td>
                    <td>{proof.spatialChecks}</td>
                    <td>Use the spatial experiment and explain the result</td>
                  </tr>
                  <tr>
                    <td>Complete Jacobian reconstruction</td>
                    <td>{proof.capstone}</td>
                    <td>Eleven linked numerical checks; source: J12</td>
                  </tr>
                  <tr>
                    <td>Executed implementation</td>
                    <td>{proof.code}</td>
                    <td>
                      {proof.code
                        ? "Isolated workshop tests passed"
                        : "Runner-tested implementation pending"}
                    </td>
                  </tr>
                  <tr>
                    <td>Delayed spatial numerical recall</td>
                    <td>{proof.retention}</td>
                    <td>
                      <a href="/?view=spatial&lab=retrieval">Review schedule</a>
                    </td>
                  </tr>
                </tbody>
              </table>
              <h4>Unresolved misconceptions</h4>
              <p>
                {proof.unresolved
                  ? "A latest check needs review. Use the misconception experiment below, reconstruct the distinction, then return for a new independent case."
                  : "No unresolved failure in the recorded checks for this concept. Missing evidence still remains pending."}
              </p>
              <p>{material.misconception}</p>
              <div className="knowledge-links">
                {labLinks(id).map((x) => (
                  <a href={x.href} key={x.href}>
                    Remediate: {x.label}
                  </a>
                ))}
              </div>
              <p>
                Free-form explanations and drafts are available in their source
                labs and remain ungraded. Refresh this view after completing
                another activity to reload its evidence.
              </p>
            </article>
          )}
        </div>
      </div>
      <button disabled={!ready} onClick={exportBook}>
        Export personal study handbook
      </button>
      {storageError && <p role="alert">{storageError}</p>}
    </section>
  );
}
