import { describe, it, expect } from "vitest";
import {
  mechanismIds,
  mechanisms,
  serialKinematics,
  finiteColumn,
  singularSystem,
  differentialIK,
  ikTrace,
  forceMapping,
  singleDifferential,
  symmetricEigen,
} from "../lib/engineering";
import { norm3, sub3 } from "../lib/spatial";
import { fk, jacobian } from "../lib/math";
const close = (a: number[], b: number[], tol = 1e-7) =>
  a.forEach((x, i) => expect(Math.abs(x - b[i])).toBeLessThan(tol));
describe("serial mechanism authority", () => {
  it("matches independent two-link trigonometry and Jacobian over changed configurations", () => {
    for (let i = 0; i < 50; i++) {
      const q = [i * 0.13, -i * 0.19],
        m = serialKinematics("planar2", q),
        s = { q1: q[0], q2: q[1], l1: 1.2, l2: 0.8 };
      close(m.tip, fk(s).tip);
      m.jacobian.slice(0, 2).forEach((r, k) => close(r, jacobian(s)[k]));
    }
  });
  it("keeps rigid offsets constant and matches every translational and angular column to finite perturbations", () => {
    for (const id of mechanismIds) {
      const q = mechanisms[id].home,
        m = serialKinematics(id, q);
      m.joints.forEach((j, i) => {
        expect(norm3(sub3(j.end, j.sliderEnd))).toBeCloseTo(j.length, 10);
        const c = finiteColumn(id, q, i, 1e-6);
        close(c.estimate, c.analytic, 3e-6);
        const next = [...q];
        next[i] += 1e-6;
        const r = serialKinematics(id, next).rotation;
        const dr = r.map((row, k) =>
          row.map((x, h) => (x - m.rotation[k][h]) / 1e-6),
        );
        const omega = dr.map((row) =>
          m.rotation.map((col) => row.reduce((s, x, k) => s + x * col[k], 0)),
        );
        close([omega[2][1], omega[0][2], omega[1][0]], m.angular[i], 2e-6);
      });
    }
  });
  it("upstream changes move downstream links while independent RRP prismatic extension holds earlier frames", () => {
    const a = serialKinematics("rrp", [0.2, 0.5, 0.1]),
      b = serialKinematics("rrp", [0.2, 0.5, 0.8]);
    close(a.joints[1].end, b.joints[1].end);
    close(sub3(b.tip, a.tip), [0, 0, 0.7]);
    expect(
      norm3(sub3(serialKinematics("rrp", [0.8, 0.5, 0.1]).tip, a.tip)),
    ).toBeGreaterThan(0.3);
  });
  it("analytic Jdot yields correct acceleration from a second time difference for every mechanism", () => {
    for (const model of mechanismIds) {
      const q = mechanisms[model].home,
        qd = q.map((_, i) => 0.2 + i * 0.05),
        qdd = q.map((_, i) => -0.1 + i * 0.03),
        m = serialKinematics(model, q, qd, qdd),
        h = 1e-4;
      const at = (t: number) =>
        serialKinematics(
          model,
          q.map((x, i) => x + qd[i] * t + 0.5 * qdd[i] * t * t),
        ).tip;
      const a = at(h),
        b = at(-h),
        z = at(0);
      close(
        m.acceleration,
        a.map((x, i) => (x - 2 * z[i] + b[i]) / (h * h)),
        2e-6,
      );
    }
  });
  it("constant nonzero angular speed gives centripetal acceleration and zero speed does not erase J", () => {
    const a = serialKinematics("revolute", [Math.PI / 2], [0.5], [0]);
    close(a.acceleration, [0, -0.5, 0]);
    const b = serialKinematics("revolute", [Math.PI / 2], [0]);
    close(b.velocity, [0, 0, 0]);
    expect(norm3(b.columns[0])).toBeCloseTo(2);
  });
});
describe("spectral velocity and inverse tools", () => {
  it("eigenpairs reconstruct arbitrary symmetric Gram matrices and singular directions", () => {
    for (let k = 0; k < 40; k++) {
      const j = [
        [Math.sin(k), 1, 0.2],
        [0.3, Math.cos(k), 0.8],
        [0.6, 0.1, Math.sin(0.3 * k)],
      ];
      const g = j.map((a) =>
          j.map((b) => a.reduce((s, x, i) => s + x * b[i], 0)),
        ),
        e = symmetricEigen(g);
      e.vectors.forEach((u, i) =>
        close(
          g.map((r) => r.reduce((s, x, h) => s + x * u[h], 0)),
          u.map((x) => x * e.values[i]),
          1e-9,
        ),
      );
      const sv = singularSystem(j);
      expect(sv.values[0]).toBeGreaterThanOrEqual(sv.values[1]);
    }
  });
  it("reveals rank loss, unreachable instantaneous velocity and direct inverse rejection", () => {
    const j = serialKinematics("planar2", [0, 0]).jacobian.slice(0, 2),
      sv = singularSystem(j);
    expect(sv.rank).toBe(1);
    expect(sv.condition).toBe(Infinity);
    expect(differentialIK(j, [1, 0], "inverse", 0).rates).toBeNull();
    const p = differentialIK(j, [1, 0], "pseudoinverse", 0);
    close(p.achieved, [0, 0]);
    close(p.residual, [1, 0]);
  });
  it("pseudoinverse and direct inverse recover feasible velocities while damping trades residual for joint speed", () => {
    const j = serialKinematics("planar2", [0.3, 0.6]).jacobian.slice(0, 2),
      v = [0.1, -0.2],
      a = differentialIK(j, v, "inverse", 0),
      b = differentialIK(j, v, "pseudoinverse", 0),
      d = differentialIK(j, v, "damped", 0.3);
    close(a.achieved, v);
    close(b.rates!, a.rates!);
    expect(Math.hypot(...d.rates!)).toBeLessThan(Math.hypot(...a.rates!));
    expect(Math.hypot(...d.residual)).toBeGreaterThan(0);
  });
  it("solver reports monotone accepted iterations, convergence and unreachable failure honestly", () => {
    const t = ikTrace("planar2", [0.6, 0.8], [0.8, 1, 0]);
    expect(t.at(-1)!.status).toBe("converged");
    t.slice(1).forEach((r, i) => expect(r.error).toBeLessThan(t[i].error));
    const bad = ikTrace("planar2", [0, 0], [4, 0, 0]);
    expect(bad.at(-1)!.status).toContain("stalled");
    expect(bad.at(-1)!.error).toBeGreaterThan(1);
  });
  it("force transpose satisfies power for all supported joint types", () => {
    for (const model of mechanismIds) {
      const q = mechanisms[model].home,
        qd = q.map((_, i) => 0.1 + i * 0.2),
        f = forceMapping(model, q, qd, [2, -3, 4]);
      expect(f.cartesianPower).toBeCloseTo(f.jointPower, 10);
    }
  });
  it("distinguishes second position sensitivity from time acceleration and secant convergence", () => {
    const a = singleDifferential(2, Math.PI / 3, 0.5, 0.2, 0.1),
      b = singleDifferential(2, Math.PI / 3, 0.5, 0.2, 0.001);
    expect(Math.abs(b.secant - b.tangent)).toBeLessThan(
      Math.abs(a.secant - a.tangent),
    );
    expect(a.hx).toBeCloseTo(-1);
    expect(a.ax).toBeCloseTo(-Math.sqrt(3) * 0.2 - 0.25);
  });
});

import { differentialMotion } from "../lib/engineering";
it("differential-IK animation integrates the same command shown by its live velocity arrows", () => {
  const q = [0.6, 0.8],
    desired = [0.05, -0.03],
    h = 0.0001,
    a = differentialMotion(q, desired, "damped", 0.1, 0.1),
    b = differentialMotion(q, desired, "damped", 0.1, 0.1 + h),
    m = serialKinematics("planar2", a.q),
    solve = differentialIK(m.jacobian.slice(0, 2), desired, "damped", 0.1),
    actual = serialKinematics("planar2", b.q).tip.map(
      (x, i) => (x - m.tip[i]) / h,
    );
  close(actual.slice(0, 2), solve.achieved, 1e-4);
  expect(differentialMotion([0, 0], [1, 0], "inverse", 0, 1).warning).toContain(
    "full-rank",
  );
  close(differentialMotion([0, 0], [1, 0], "pseudoinverse", 0, 1).q, [0, 0]);
});
