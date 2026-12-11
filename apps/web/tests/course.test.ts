import { describe, it, expect } from "vitest";
import katex from "katex";
import { courseMaterials, checkPractice } from "../lib/course";
import { lessons } from "../lib/curriculum";
import { projectGuides } from "../lib/project-guides";
// Independently calculated reference cases for each numerical practice problem.
const referenceAnswers: Record<number, number> = {
  1: Math.hypot(2, -3, 6),
  2: (0.4 * Math.PI) / 2,
  3: 1 * 4 + 2 * -1 + 3 * 2,
  4: 3 * 2,
  5: 8 / 4,
  6: 6 * 2,
  7: 3 + 3,
  8: 3 - 1,
  9: 2 * Math.sin(Math.PI / 2),
  10: 1 * 1 * -1,
  11: 1,
  12: 3,
  13: Math.cos(Math.PI / 3),
  14: -3,
  15: 0.4 + 0.15,
  16: Math.abs(2 - 0.75),
  17: 0.4,
  18: 2,
  19: 2 * Math.cos(Math.PI / 2) + Math.cos(0),
  20: 0.35,
  21: (1 + 1 - 1 - 1) / 2,
  22: [90, -90].filter((q) => q >= 0 && q <= 150).length,
  23: 0.8 * 0.5,
  24: 2 * 0.25,
  25: 0.3,
  26: (3.01 ** 2 - 2.99 ** 2) / 0.02,
  27: 1.5 * Math.sin(0),
  28: 1 + (10 - 2) / 2,
  29: (1 * 2) / (1 + 1),
  30: 3 / 6,
  31: 1 + 2 * (3 * 0.5 ** 2 - 2 * 0.5 ** 3),
  32: 10 - 15 + 6,
  33: 1 + 0.25 * (5 - 1),
  34: 1.8 - 1.5,
  35: 9 / 3 ** 2,
  36: 3 * 0.4 ** 2,
  37: 2 * 9.81 * 0.3,
  38: 0.5 * 4 * 2 ** 2,
  39: 1 * 1 ** 2 * 3,
  40: 0.2 * 5,
  41: (12 - 1 - 3) / 4,
  42: 4 * (2 - 1.5),
  43: 2 * 0.5 + 1 * 0.2 + 3 * -0.1,
  44: 3 * 2 + 1 + 4,
  45: (2 * Math.PI * 512) / 2048,
  49: 0.7 - 0.6,
  50: Math.hypot(0.006, 0.008),
};
describe("course content and learning checks", () => {
  it("provides readable materials and valid mathematics for every curriculum entry", () => {
    expect(Object.keys(courseMaterials)).toHaveLength(50);
    for (const lesson of lessons) {
      const content = courseMaterials[lesson.id];
      expect(content.explanation.length).toBeGreaterThanOrEqual(2);
      expect(() =>
        katex.renderToString(content.equation, {
          throwOnError: true,
          trust: false,
        }),
      ).not.toThrow();
      expect(content.derivation).toHaveLength(3);
      expect(content.example.steps).toHaveLength(3);
      expect(content.practice.solution.length).toBeGreaterThanOrEqual(2);
      expect(
        content.references.every((ref) => ref.url.startsWith("https://")),
      ).toBe(true);
    }
  });
  for (const [id, value] of Object.entries(referenceAnswers))
    it(`lesson ${id} practice agrees with an independent reference calculation`, () => {
      expect(Number(courseMaterials[id].practice.answer)).toBeCloseTo(value, 8);
      expect(checkPractice(Number(id), String(value))).toBe(true);
      expect(checkPractice(Number(id), String(value + 10))).toBe(false);
    });
  it("handles conceptual ROS interface and configuration checks", () => {
    expect(checkPractice(46, "Action")).toBe(true);
    expect(checkPractice(46, "Service")).toBe(false);
    expect(checkPractice(47, "src")).toBe(true);
    expect(checkPractice(48, "inertial")).toBe(true);
  });
  it("does not accept blank, invalid or nonfinite numerical input", () => {
    for (const response of ["", " ", "NaN", "Infinity", "7 m"])
      expect(checkPractice(1, response)).toBeNull();
  });
  it("provides actionable project workbooks linked to valid lessons", () => {
    expect(projectGuides).toHaveLength(7);
    for (const project of projectGuides) {
      expect(project.deliverables).toHaveLength(3);
      expect(project.checks).toHaveLength(3);
      expect(
        project.lessons.every((id) => lessons.some((l) => l.id === id)),
      ).toBe(true);
    }
  });
});
