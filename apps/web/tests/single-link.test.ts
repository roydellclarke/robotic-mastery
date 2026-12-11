import { describe, it, expect } from "vitest";
import { singleLink, rightAngleDifference } from "../lib/single-link";
describe("single-link explanatory demonstration", () => {
  it("converts angular rate to signed Cartesian components", () => {
    const s = singleLink(2, Math.PI / 2, 0.5);
    expect(s.x).toBeCloseTo(0, 12);
    expect(s.y).toBe(2);
    expect(s.jx).toBe(-2);
    expect(s.vx).toBe(-1);
    expect(s.vy).toBeCloseTo(0, 12);
    expect(singleLink(2, 0, 0.5).vy).toBe(1);
    expect(singleLink(2, Math.PI / 2, -0.5).vx).toBe(1);
  });
  it("matches independent time differences, stays tangent and preserves speed at constant rate", () => {
    for (let i = 0; i < 100; i++) {
      const q = i * 0.13,
        rate = (i - 50) / 50,
        h = 1e-6,
        s = singleLink(2, q, rate);
      const before = singleLink(2, q - rate * h, 0),
        after = singleLink(2, q + rate * h, 0);
      expect((after.x - before.x) / (2 * h)).toBeCloseTo(s.vx, 7);
      expect((after.y - before.y) / (2 * h)).toBeCloseTo(s.vy, 7);
      expect(s.x * s.vx + s.y * s.vy).toBeCloseTo(0, 12);
      expect(Math.hypot(s.vx, s.vy)).toBeCloseTo(s.speed, 12);
    }
  });
  it("finite-angle sensitivity approaches the radian derivative as the increment shrinks", () => {
    const large = rightAngleDifference(2, 5),
      small = rightAngleDifference(2, 0.001);
    expect(Math.abs(small.slope + 2)).toBeLessThan(Math.abs(large.slope + 2));
    expect(small.slope).toBeCloseTo(-2, 8);
    const d = rightAngleDifference(2, 0.1);
    expect(d.h).toBeCloseTo(Math.PI / 1800, 12);
    expect(d.before).toBeCloseTo(0.0034906567, 9);
    expect(d.after).toBeCloseTo(-0.0034906567, 9);
  });
});
