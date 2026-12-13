import { describe, it, expect } from "vitest";
import {
  knowledgeEdges,
  labLinks,
  emptySources,
  conceptEvidence,
  loadKnowledge,
} from "../lib/knowledge";
import {
  engineeringTask,
  evidenceQuestion,
  loadEngineeringBook,
  emptyEngineeringBook,
  engineeringReview,
} from "../lib/engineering-evidence";
import { engineeringIds } from "../lib/engineering";
describe("knowledge connections and evidence provenance", () => {
  it("reviews latest current-edition evidence without erasing successes or crediting legacy checks", () => {
    const book = emptyEngineeringBook();
    const add = (passed: boolean, at: number, questionVersion?: 2) => {
      book.attempts.push({
        lab: "revolute",
        dimension: "concept",
        seed: 0,
        answer: passed ? 0 : 1,
        expected: 0,
        passed,
        at,
        questionVersion,
      });
    };
    add(true, 1);
    expect(engineeringReview(book, "revolute")[0]).toMatchObject({
      status: "Not yet checked",
      legacyCases: 1,
      verifiedCases: 0,
    });
    add(false, 3, 2);
    add(true, 2, 2);
    expect(engineeringReview(book, "revolute")[0]).toMatchObject({
      status: "Needs reconstruction",
      needsReview: true,
      verifiedCases: 1,
    });
    expect(engineeringReview(book, "revolute")[1].status).toBe(
      "Not yet checked",
    );
    expect(engineeringReview(book, "prismatic")[0].status).toBe(
      "Not yet checked",
    );
    add(true, 4, 2);
    expect(engineeringReview(book, "revolute")[0]).toMatchObject({
      status: "Latest case verified",
      needsReview: false,
      verifiedCases: 2,
      legacyCases: 1,
    });
    expect(book.attempts).toHaveLength(4);
  });
  it("connects all fifty lessons in an acyclic graph with meaningful edge reasons", () => {
    const visited = new Set<number>(),
      active = new Set<number>();
    function walk(id: number) {
      if (active.has(id)) throw Error("cycle");
      if (visited.has(id)) return;
      active.add(id);
      for (const e of knowledgeEdges.filter((e) => e.to === id)) {
        expect(e.reason.length).toBeGreaterThan(35);
        walk(e.from);
      }
      active.delete(id);
      visited.add(id);
    }
    for (let i = 1; i <= 50; i++) walk(i);
    expect(visited.size).toBe(50);
    expect(knowledgeEdges.some((e) => e.from === 6 && e.to === 24)).toBe(true);
    expect(labLinks(24).some((l) => l.href.includes("j5"))).toBe(true);
  });
  it("does not turn notes or absent evidence into mastery and keeps failed dimensions separate", () => {
    const s = emptySources();
    expect(
      conceptEvidence(24, s, Date.now()).dimensions.every(
        (d) => d.verified === 0,
      ),
    ).toBe(true);
    s.engineering.attempts.push({
      lab: "j5",
      dimension: "numeric",
      answer: 99,
      expected: 0,
      passed: false,
      seed: 0,
      at: 1,
    });
    const e = conceptEvidence(24, s, 2);
    expect(e.unresolved).toBe(true);
    expect(e.code).toBe(0);
    expect(
      e.dimensions.find((d) => d.dimension === "derivation")?.needsReview,
    ).toBe(false);
  });
  it("validates all generated engineering tasks and rejects falsified stored grades", () => {
    for (const lab of engineeringIds)
      for (let seed = 0; seed < 10; seed++) {
        expect(Number.isFinite(engineeringTask(lab, seed).expected)).toBe(true);
        const b = emptyEngineeringBook(),
          e = evidenceQuestion(lab, "numeric", seed).expected;
        b.attempts.push({
          lab,
          dimension: "numeric",
          seed,
          answer: e,
          expected: e,
          passed: true,
          at: 1,
        });
        expect(loadEngineeringBook(JSON.stringify(b)).attempts).toHaveLength(1);
        b.attempts[0].expected = 999;
        expect(loadEngineeringBook(JSON.stringify(b)).attempts).toHaveLength(0);
      }
  });
  it("preserves notes and deduplicates only valid bookmarks", () => {
    expect(
      loadKnowledge(
        JSON.stringify({
          version: 1,
          bookmarks: [1, 1, 50, 99],
          notes: { 24: "sensitivity" },
        }),
      ),
    ).toMatchObject({ bookmarks: [1, 50], notes: { 24: "sensitivity" } });
  });
});
