import { describe, it, expect } from "vitest";
import {
  capstoneCase,
  gradeCapstone,
  loadCapstone,
} from "../lib/jacobian-capstone";
import {
  evidenceQuestionV2,
  evidenceQuestion,
  emptyEngineeringBook,
  loadEngineeringBook,
} from "../lib/engineering-evidence";
import { engineeringIds } from "../lib/engineering";
describe("linked independent reconstruction", () => {
  it("checks every Jacobian and velocity relationship independently across changed arms and postures", () => {
    for (let seed = 0; seed < 30; seed++) {
      const c = capstoneCase(seed);
      expect(c.expected).toHaveLength(11);
      expect(gradeCapstone(seed, c.expected).every(Boolean)).toBe(true);
      expect(c.expected[8]).toBeCloseTo(
        c.state.l1 * c.state.l2 * Math.sin(c.state.q2),
        10,
      );
      expect(c.expected[9]).toBeCloseTo(0.5, 10);
      expect(c.expected[10]).toBeCloseTo(-0.25, 10);
      for (let i = 0; i < 11; i++) {
        const bad = [...c.expected];
        bad[i] += 1;
        expect(gradeCapstone(seed, bad).filter((x) => !x)).toHaveLength(1);
      }
    }
  });
  it("keeps valid historical evidence and rejects false all-pass claims", () => {
    const expected = capstoneCase(0).expected,
      b = {
        version: 1,
        attempts: [{ at: 1, seed: 0, answers: expected, passed: true }],
      };
    expect(loadCapstone(JSON.stringify(b)).attempts).toHaveLength(1);
    b.attempts[0].answers[2] += 1;
    expect(loadCapstone(JSON.stringify(b)).attempts).toHaveLength(0);
  });
  it("versions topic-specific questions without discarding first-edition learner evidence", () => {
    for (const lab of engineeringIds)
      for (const dimension of [
        "concept",
        "spatial",
        "derivation",
        "diagnosis",
      ] as const) {
        const old = evidenceQuestion(lab, dimension, 1),
          next = evidenceQuestionV2(lab, dimension, 1),
          b = emptyEngineeringBook();
        b.attempts.push(
          {
            lab,
            dimension,
            seed: 1,
            answer: old.expected,
            expected: old.expected,
            passed: true,
            at: 1,
          },
          {
            lab,
            dimension,
            seed: 1,
            answer: next.expected,
            expected: next.expected,
            passed: true,
            at: 2,
            questionVersion: 2,
          },
        );
        expect(loadEngineeringBook(JSON.stringify(b)).attempts).toHaveLength(2);
        expect(next.options).toBeDefined();
        expect(next.options![next.expected]).toBeTruthy();
      }
  });
});
