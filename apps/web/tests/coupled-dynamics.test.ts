import { describe, it, expect } from "vitest";
import {
  initialArmDynamics,
  massMatrix,
  lagrangeDynamics,
  recursiveNewtonEuler,
  forwardDynamics,
  initialCoupledControl,
  coupledControl,
  type Pair,
} from "../lib/coupled-dynamics";
describe("coupled vertical 2R dynamics and sampled model-based control", () => {
  it("matches independent forward/backward Newton–Euler against Lagrange over varied states", () => {
    for (let n = 0; n < 150; n++) {
      const p = {
          m1: 0.5 + (n % 7) * 0.2,
          m2: 0.4 + (n % 5) * 0.3,
          l1: 0.7 + (n % 4) * 0.2,
          l2: 0.5 + (n % 3) * 0.2,
          g: n % 2 ? 9.81 : 0,
        },
        q: Pair = [Math.sin(n), Math.cos(0.3 * n)],
        qd: Pair = [Math.cos(n), Math.sin(n * 0.7)],
        qdd: Pair = [Math.sin(n * 0.2), -Math.cos(n)];
      const a = lagrangeDynamics(p, q, qd, qdd),
        b = recursiveNewtonEuler(p, q, qd, qdd);
      expect(a.mass[0][1]).toBe(a.mass[1][0]);
      expect(a.mass[0][0] * a.mass[1][1] - a.mass[0][1] ** 2).toBeGreaterThan(
        0,
      );
      for (let i = 0; i < 2; i++) {
        expect(b.torque[i]).toBeCloseTo(a.torque[i], 10);
        expect(forwardDynamics(p, q, qd, a.torque)[i]).toBeCloseTo(qdd[i], 9);
      }
    }
  });
  it("reconstructs static torques and energy derivatives independently", () => {
    const p = initialArmDynamics(),
      q: Pair = [0.4, 0.7],
      qd: Pair = [0.3, -0.4],
      h = 1e-6,
      d = lagrangeDynamics(p, q, qd, [0, 0]);
    for (let i = 0; i < 2; i++) {
      const a = [...q] as Pair,
        b = [...q] as Pair;
      a[i] -= h;
      b[i] += h;
      const gradient =
        (lagrangeDynamics(p, b, [0, 0], [0, 0]).potential -
          lagrangeDynamics(p, a, [0, 0], [0, 0]).potential) /
        (2 * h);
      expect(gradient).toBeCloseTo(d.gravity[i], 7);
    }
    const flat = lagrangeDynamics(p, [0, 0], [0, 0], [0, 0]);
    expect(flat.torque[0]).toBeCloseTo(9.81 * (0.6 + 1.2 + 0.4), 10);
    expect(flat.torque[1]).toBeCloseTo(9.81 * 0.4, 10);
    const vertical = lagrangeDynamics(p, [Math.PI / 2, 0], [0, 0], [0, 0]);
    expect(Math.hypot(...vertical.torque)).toBeCloseTo(0, 10);
    // dK/dt = qdot^T (M qddot + velocity bias), checked through a time perturbation.
    const qdd: Pair = [-0.2, 0.7],
      a = q.map((x, i) => x - qd[i] * h) as Pair,
      b = q.map((x, i) => x + qd[i] * h) as Pair,
      va = qd.map((x, i) => x - qdd[i] * h) as Pair,
      vb = qd.map((x, i) => x + qdd[i] * h) as Pair,
      dk =
        (lagrangeDynamics(p, b, vb, qdd).kinetic -
          lagrangeDynamics(p, a, va, qdd).kinetic) /
        (2 * h),
      dynamics = lagrangeDynamics(p, q, qd, qdd);
    expect(dk).toBeCloseTo(
      qd.reduce(
        (sum, x, i) => sum + x * (dynamics.inertial[i] + dynamics.velocity[i]),
        0,
      ),
      7,
    );
    expect(massMatrix(p, q)[0][1]).not.toBe(0);
  });
  it("tracks with computed torque, exposes saturation, and converges under step refinement", () => {
    const settings = initialCoupledControl(),
      rows = coupledControl(settings),
      end = rows.at(-1)!;
    expect(Math.hypot(...end.error)).toBeLessThan(0.001);
    const refined = coupledControl({ ...settings, dt: 0.0025 }).at(-1)!;
    expect(Math.hypot(...end.q.map((x, i) => x - refined.q[i]))).toBeLessThan(
      0.001,
    );
    const limited = coupledControl({ ...settings, torqueLimit: 2 });
    expect(limited.some((r) => r.saturated)).toBe(true);
    expect(limited.every((r) => r.torque.every((x) => Math.abs(x) <= 2))).toBe(
      true,
    );
    expect(Math.hypot(...limited.at(-1)!.error)).toBeGreaterThan(0.1);
    expect(() => coupledControl({ ...settings, dt: 0 })).toThrow();
  });
});
