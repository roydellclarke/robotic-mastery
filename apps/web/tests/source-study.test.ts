import { describe, it, expect } from "vitest";
import {
  constraintRank,
  angularDifferenceDegrees,
  chapterTwoSources,
  dofChecks,
} from "../lib/source-study";
// Independent model: point velocity v + omega × r = 0 for a body point fixed in space.
function fixedPoint([x, y, z]: number[]) {
  return [
    [1, 0, 0, 0, z, -y],
    [0, 1, 0, -z, 0, x],
    [0, 0, 1, y, -x, 0],
  ];
}
describe("degrees-of-freedom study calculations", () => {
  it("counts independent locks for every checkbox combination, including a duplicate equation", () => {
    for (let mask = 0; mask < 64; mask++) {
      const rows = Array.from({ length: 6 }, (_, i) => i)
        .filter((i) => mask & (1 << i))
        .map((i) => Array.from({ length: 6 }, (_, j) => (i === j ? 1 : 0)));
      const count = rows.length;
      expect(constraintRank(rows, 6)).toBe(count);
      expect(constraintRank([...rows, [2, 0, 0, 0, 0, 0]], 6)).toBe(
        count + (mask & 1 ? 0 : 1),
      );
    }
  });
  it("does not count a scaled or combined redundant equation twice", () => {
    expect(
      constraintRank(
        [
          [1, 1, 0],
          [2, 2, 0],
          [0, 0, 0],
        ],
        3,
      ),
    ).toBe(1);
    expect(
      constraintRank(
        [
          [1, 0, 0],
          [0, 1, 0],
          [2, 3, 0],
        ],
        3,
      ),
    ).toBe(2);
  });
  it("derives pinning answers from the independent point-velocity constraints", () => {
    const cases = [
      ["pinned-point", fixedPoint([0, 0, 0])],
      ["pinned-line", [...fixedPoint([0, 0, 0]), ...fixedPoint([1, 0, 0])]],
      [
        "collinear",
        [
          ...fixedPoint([0, 0, 0]),
          ...fixedPoint([1, 0, 0]),
          ...fixedPoint([2, 0, 0]),
        ],
      ],
      [
        "noncollinear",
        [
          ...fixedPoint([0, 0, 0]),
          ...fixedPoint([1, 0, 0]),
          ...fixedPoint([0, 1, 0]),
        ],
      ],
    ] as const;
    for (const [id, rows] of cases)
      expect(Number(dofChecks.find((check) => check.id === id)!.answer)).toBe(
        6 - constraintRank([...rows], 6),
      );
  });
  it("handles wrapped angles by their shortest signed difference", () => {
    expect(angularDifferenceDegrees(179, -179)).toBe(2);
    expect(angularDifferenceDegrees(-179, 179)).toBe(-2);
    expect(angularDifferenceDegrees(0, 360)).toBe(0);
  });
  it("rejects malformed and nonfinite constraint matrices", () => {
    expect(() => constraintRank([[1]], 6)).toThrow();
    expect(() => constraintRank([[Infinity]], 1)).toThrow();
    expect(() => constraintRank([], 0)).toThrow();
  });
  it("links five verified official transcript pages and only the identified embedded video", () => {
    expect(chapterTwoSources).toHaveLength(5);
    expect(chapterTwoSources[0].videoId).toBe("z29hYlagOYM");
    expect(
      chapterTwoSources.every((source) =>
        source.url.startsWith(
          "https://modernrobotics.northwestern.edu/nu-gm-book-resource/",
        ),
      ),
    ).toBe(true);
  });
});
