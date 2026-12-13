import { describe, it, expect } from "vitest";
import { emptySources } from "../lib/knowledge";
import { learningSteps, recordedPracticeLessons } from "../lib/adaptive-path";
import { evidenceQuestionV2 } from "../lib/engineering-evidence";
import { recordRetrieval } from "../lib/spatial-retrieval";
describe("evidence-based learning recommendations", () => {
  it("recomputes lesson practice rather than treating notes or stored grade flags as evidence", () => {
    expect(
      recordedPracticeLessons((key) =>
        key === "academy-lesson-v1-1"
          ? JSON.stringify({
              attempts: 1,
              response: "5",
              correct: true,
              notes: "Read everything",
            })
          : null,
      ),
    ).toEqual([]);
    expect(
      recordedPracticeLessons((key) =>
        key === "academy-lesson-v1-1"
          ? JSON.stringify({ attempts: 1, response: "7", correct: false })
          : null,
      ),
    ).toEqual([1]);
  });
  it("keeps missing prerequisites distinct from failure and allows exploration", () => {
    const steps = learningSteps(24, emptySources(), 1000);
    expect(steps.some((s) => s.kind === "repair")).toBe(false);
    expect(
      steps.some(
        (s) =>
          s.kind === "prerequisite" &&
          s.reason.includes("not assessed, not failed"),
      ),
    ).toBe(true);
    expect(steps.at(-1)?.href).toBe("/?lesson=24");
  });
  it("prioritizes current failed dimensions and actual due recall without inventing retention", () => {
    const s = emptySources(),
      expected = evidenceQuestionV2("j5", "numeric", 0).expected;
    s.engineering.attempts.push({
      lab: "j5",
      dimension: "numeric",
      seed: 0,
      at: 1000,
      answer: expected + 1,
      expected,
      passed: false,
      questionVersion: 2,
    });
    s.retrieval = recordRetrieval(s.retrieval, "coordinates", 0, 2, 1000).book;
    expect(learningSteps(24, s, 2000).some((r) => r.kind === "due")).toBe(
      false,
    );
    const steps = learningSteps(24, s, 86401001);
    expect(steps[0].kind).toBe("repair");
    expect(steps.some((r) => r.kind === "due")).toBe(true);
    s.engineering.attempts.push({
      lab: "j5",
      dimension: "numeric",
      seed: 1,
      at: 3000,
      answer: 0,
      expected: 0,
      passed: true,
      questionVersion: 2,
    });
    expect(
      learningSteps(24, s, 86401001).some((r) => r.kind === "repair"),
    ).toBe(false);
  });
});
