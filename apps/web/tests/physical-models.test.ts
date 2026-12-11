import { describe, it, expect } from "vitest";
import {
  timeScaling,
  rodDynamics,
  controlTrace,
  initialControl,
} from "../lib/physical-models";
import { deepCourse } from "../lib/deep-course";
describe("trajectory dynamics and sampled control", () => {
  it("derives cubic/quintic endpoints and time derivative scaling independently", () => {
    for (const order of ["cubic", "quintic"] as const) {
      expect(timeScaling(0, 2, order)).toMatchObject({ s: 0, sd: 0 });
      expect(timeScaling(1, 2, order)).toMatchObject({ s: 1, sd: 0 });
      for (let i = 1; i < 20; i++) {
        const u = i / 20,
          h = 1e-5,
          a = timeScaling(u, 2, order),
          before = timeScaling(u - h, 2, order),
          after = timeScaling(u + h, 2, order);
        expect((after.s - before.s) / (4 * h)).toBeCloseTo(a.sd, 7);
        expect((after.sd - before.sd) / (4 * h)).toBeCloseTo(a.sdd, 7);
        expect(timeScaling(u, 4, order).sd).toBeCloseTo(a.sd / 2);
        expect(timeScaling(u, 4, order).sdd).toBeCloseTo(a.sdd / 4);
      }
    }
    expect(timeScaling(0, 2, "quintic").sdd).toBe(0);
    expect(timeScaling(1, 2, "quintic").sdd).toBe(0);
    expect(timeScaling(0, 2, "cubic").sdd).toBe(1.5);
  });
  it("forward/inverse rod dynamics agree and inertia/energy respect units and signs", () => {
    for (let i = 0; i < 40; i++) {
      const q = i * 0.17,
        a = rodDynamics(1.3, 0.8, q, 0.7, -0.3, 0),
        b = rodDynamics(1.3, 0.8, q, 0.7, 0, a.required);
      expect(b.acceleration).toBeCloseTo(-0.3, 12);
      expect(a.kinetic).toBeGreaterThanOrEqual(0);
    }
    const a = rodDynamics(1, 1, 0, 0, 0, 0);
    expect(a.inertia).toBeCloseTo(1 / 3);
    expect(a.gravity).toBeCloseTo(4.905);
    expect(a.acceleration).toBeCloseTo(-14.715);
    expect(rodDynamics(1, 2, 0, 0, 0, 0).inertia).toBeCloseTo(4 * a.inertia);
  });
  it("feedback reduces final error, gravity compensation balances the declared model and saturation is explicit", () => {
    const closed = controlTrace(initialControl),
      open = controlTrace({ ...initialControl, feedback: false });
    expect(Math.abs(1 - closed.at(-1)!.q)).toBeLessThan(0.05);
    expect(Math.abs(1 - open.at(-1)!.q)).toBeGreaterThan(1);
    const compensated = controlTrace({
        ...initialControl,
        gravity: true,
        compensation: true,
      }),
      uncompensated = controlTrace({ ...initialControl, gravity: true });
    expect(Math.abs(1 - compensated.at(-1)!.q)).toBeLessThan(
      Math.abs(1 - uncompensated.at(-1)!.q),
    );
    const clipped = controlTrace({ ...initialControl, limit: 0.5 });
    expect(clipped.some((r) => r.saturated)).toBe(true);
    expect(clipped.every((r) => Math.abs(r.torque) <= 0.5)).toBe(true);
  });
  it("sensor quantization and delay change measured response without nondeterminism", () => {
    const s = { ...initialControl, quantization: 0.05, delay: 0.1 },
      a = controlTrace(s);
    expect(a).toEqual(controlTrace(s));
    expect(a.some((r) => Math.abs(r.q - r.measured) > 0.01)).toBe(true);
    a.forEach((r) =>
      expect(r.measured / 0.05).toBeCloseTo(Math.round(r.measured / 0.05), 9),
    );
  });
  it("all fifty core lessons have explicit reconstruction and worked reasoning", () => {
    for (let i = 1; i <= 50; i++) {
      expect(deepCourse[i], `lesson ${i}`).toBeDefined();
      expect(deepCourse[i].bridges.length).toBeGreaterThanOrEqual(3);
      expect(deepCourse[i].worked.length).toBeGreaterThanOrEqual(3);
      expect(deepCourse[i].limits.length).toBeGreaterThanOrEqual(2);
    }
  });
});
