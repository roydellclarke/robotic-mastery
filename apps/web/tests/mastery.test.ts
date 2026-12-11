import { describe, it, expect } from "vitest";
import { fk, ik, jacobian } from "../lib/math";
import {
  spectrum,
  velocity,
  question,
  skills,
  record,
  emptyPortfolio,
  evidence,
} from "../lib/mastery";
describe("workshop mathematical truth", () => {
  it("matches analytical Jacobian against independent central differences", () => {
    for (let i = 0; i < 100; i++) {
      const s = {
        q1: i * 0.17 - 2,
        q2: i * 0.13 - 3,
        l1: 0.5 + i * 0.013,
        l2: 0.8 + i * 0.007,
      };
      const j = jacobian(s),
        h = 1e-6;
      for (let c = 0; c < 2; c++) {
        const k = c ? "q2" : "q1";
        const a = fk({ ...s, [k]: s[k] + h }).tip,
          b = fk({ ...s, [k]: s[k] - h }).tip;
        for (let r = 0; r < 2; r++)
          expect(j[r][c]).toBeCloseTo((a[r] - b[r]) / (2 * h), 7);
      }
    }
  });
  it("reconstructs both IK branches and detects unreachable targets", () => {
    for (let i = 0; i < 50; i++) {
      const s = { q1: i * 0.13, q2: 0.2 + i * 0.03, l1: 1.3, l2: 0.8 };
      const t = fk(s).tip;
      for (const b of ik(t[0], t[1], s.l1, s.l2)) {
        expect(fk(b).tip[0]).toBeCloseTo(t[0], 9);
        expect(fk(b).tip[1]).toBeCloseTo(t[1], 9);
      }
    }
    expect(() => ik(4, 0, 1, 1)).toThrow();
  });
  it("reports physical rank loss and nonzero remaining velocity", () => {
    const s = { q1: 0, q2: 0, l1: 1, l2: 1 };
    expect(spectrum(s)).toMatchObject({ rank: 1, lo: 0, condition: Infinity });
    expect(velocity(s, [0.5, -0.2])).toEqual([0, 0.8]);
    expect(spectrum({ ...s, q2: 0.001 }).lo).toBeGreaterThan(0);
  });
  it("preserves determinant as the product of singular values", () => {
    for (let i = 0; i < 100; i++) {
      const s = { q1: i * 0.1, q2: i * 0.067 - 3, l1: 1.2, l2: 0.7 };
      const x = spectrum(s);
      expect(x.hi * x.lo).toBeCloseTo(Math.abs(1.2 * 0.7 * Math.sin(s.q2)), 12);
    }
  });
  it("generates varied finite independent configurations", () => {
    for (const skill of skills) {
      const cases = Array.from({ length: 30 }, (_, i) => question(skill, i));
      expect(cases.every((q) => Number.isFinite(q.answer))).toBe(true);
      expect(new Set(cases.map((q) => q.prompt)).size).toBeGreaterThan(20);
    }
  });
});
describe("evidence and retrieval scheduling", () => {
  it("never counts reading or immediate retry as retention", () => {
    let p = emptyPortfolio();
    expect(evidence(p, "fk").transfer).toBe(false);
    p = record(p, {
      skill: "fk",
      kind: "transfer",
      passed: true,
      at: 1000,
      note: "independent",
    });
    expect(p.reviews[0].due).toBe(86401000);
    p = record(p, {
      skill: "fk",
      kind: "retrieval",
      passed: true,
      at: 2000,
      note: "same day",
    });
    expect(evidence(p, "fk").retained).toBe(false);
    p = record(p, {
      skill: "fk",
      kind: "retrieval",
      passed: true,
      at: 86402000,
      note: "next day",
    });
    expect(evidence(p, "fk").retained).toBe(true);
  });
  it("does not postpone due retrieval when practicing code or derivations", () => {
    let p = record(emptyPortfolio(), {
      skill: "ik",
      kind: "transfer",
      passed: true,
      at: 1000,
      note: "",
    });
    const due = p.reviews[1].due;
    p = record(p, {
      skill: "ik",
      kind: "code",
      passed: true,
      at: 5000,
      note: "",
    });
    expect(p.reviews[1].due).toBe(due);
  });
  it("resets failed retrieval and retains misconception history", () => {
    let p = record(emptyPortfolio(), {
      skill: "jacobian",
      kind: "retrieval",
      passed: true,
      at: 1000,
      note: "",
    });
    p = record(p, {
      skill: "jacobian",
      kind: "retrieval",
      passed: false,
      at: 2000,
      note: "wrong sign",
    });
    expect(p.reviews[2]).toMatchObject({ streak: 0, due: 86402000 });
    expect(p.attempts[1].note).toBe("wrong sign");
  });
});

describe("portfolio recovery", () => {
  it("recovers invalid browser records and preserves valid evidence", async () => {
    const { loadPortfolio } = await import("../lib/mastery");
    expect(loadPortfolio("{broken")).toEqual(emptyPortfolio());
    expect(loadPortfolio("null")).toEqual(emptyPortfolio());
    const p = loadPortfolio(
      JSON.stringify({
        attempts: [
          null,
          {
            skill: "fk",
            kind: "transfer",
            passed: true,
            at: 100,
            note: "valid",
          },
          {
            skill: "bad",
            kind: "code",
            passed: true,
            at: 100,
            note: "invalid",
          },
        ],
        reviews: [{ skill: "fk", due: "bad", streak: 99 }],
        explanations: { fk: "reason", ik: 42 },
      }),
    );
    expect(p.attempts).toHaveLength(1);
    expect(p.explanations).toEqual({ fk: "reason" });
    expect(p.reviews).toHaveLength(4);
  });
  it("advances spaced intervals only when a review is actually due", () => {
    let p = emptyPortfolio(),
      at = 1000;
    for (const [i, days] of [1, 3, 7, 14, 30].entries()) {
      p = record(p, {
        skill: "fk",
        kind: "retrieval",
        passed: true,
        at,
        note: "review",
      });
      expect(p.reviews[0].due).toBe(at + days * 86400000);
      expect(p.reviews[0].streak).toBe(i + 1);
      const due = p.reviews[0].due;
      p = record(p, {
        skill: "fk",
        kind: "retrieval",
        passed: true,
        at: at + 1,
        note: "early",
      });
      expect(p.reviews[0].due).toBe(due);
      at = due;
    }
  });
});
