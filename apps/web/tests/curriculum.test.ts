import { describe, it, expect } from "vitest";
import { lessons } from "../lib/curriculum";
import { lessonOutlines } from "../lib/lesson-outlines";
describe("curriculum laboratory assignments", () => {
  it("assigns the two implemented laboratories only to their actual lessons", () => {
    expect(lessons.filter((l) => l.lab).map((l) => [l.id, l.lab])).toEqual([
      [9, "frames"],
      [19, "robot"],
    ]);
    for (const lesson of lessons)
      expect(lesson.available).toBe(lesson.lab !== null);
  });
  it("provides distinct topic-specific outlines for all 50 lessons", () => {
    expect(lessons).toHaveLength(50);
    expect(Object.keys(lessonOutlines)).toHaveLength(50);
    for (const lesson of lessons) {
      const outline = lessonOutlines[lesson.id];
      expect(outline.objective.length).toBeGreaterThan(30);
      expect(outline.experiment.length).toBeGreaterThan(30);
      expect(outline.question.endsWith("?")).toBe(true);
    }
    expect(
      new Set(Object.values(lessonOutlines).map((l) => l.experiment)).size,
    ).toBe(50);
  });
});
