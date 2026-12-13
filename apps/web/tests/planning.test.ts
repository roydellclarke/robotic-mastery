import { describe, it, expect } from "vitest";
import { Matrix4 } from "three";
import {
  dhChain,
  initialDH,
  productOfExponentials,
  workspace,
  initialWorkspace,
  initialPlan,
  planSample,
  validatePlan,
} from "../lib/planning";
import { mechanismIds, mechanisms, serialKinematics } from "../lib/engineering";
import { fk } from "../lib/math";
import {
  emptyPlanning,
  planningCase,
  loadPlanning,
} from "../lib/planning-evidence";
import { planningIds } from "../lib/planning-lessons";
describe("DH, independent space POE and task-constrained planning", () => {
  it("keeps Cartesian joint paths continuous across the +/-pi label boundary", () => {
    const s = {
      ...initialPlan(),
      space: "cartesian" as const,
      start: [Math.PI - 0.02, 0.7] as [number, number],
      end: [-Math.PI + 0.02, 0.7] as [number, number],
    };
    const a = planSample(s, 0.499),
      b = planSample(s, 0.501),
      middle = planSample(s, 0.5);
    if (!a.valid || !b.valid || !middle.valid)
      throw Error("Expected reachable short Cartesian segment");
    expect(Math.abs(a.q[0] - b.q[0])).toBeLessThan(0.001);
    expect(middle.q[0]).toBeCloseTo(Math.PI, 3);
    expect((b.q[0] - a.q[0]) / (0.002 * s.duration)).toBeCloseTo(
      middle.qd[0],
      5,
    );
  });
  it("preserves draft evidence but rejects fabricated grades and invalid cases", () => {
    for (const lab of planningIds)
      for (let seed = 0; seed < 12; seed++) {
        const b = emptyPlanning(),
          expected = planningCase(lab, seed).expected;
        b.notes[lab] = "My prediction and observation";
        b.attempts.push({
          lab,
          seed,
          expected,
          answer: expected,
          passed: true,
          at: 1,
        });
        expect(loadPlanning(JSON.stringify(b))).toEqual(b);
        b.attempts[0].answer += 1;
        const recovered = loadPlanning(JSON.stringify(b));
        expect(recovered.attempts).toHaveLength(0);
        expect(recovered.notes[lab]).toBe(b.notes[lab]);
      }
    expect(loadPlanning("bad json")).toEqual(emptyPlanning());
  });
  it("matches elementary Three transforms for both DH orders and mixed joints", () => {
    for (const convention of ["standard", "modified"] as const)
      for (let k = 0; k < 40; k++) {
        const rows = initialDH();
        rows[0].a = 0.2;
        rows[1].kind = "P";
        const q = [k * 0.13, k * 0.01, -k * 0.07];
        const actual = dhChain(rows, q, convention),
          expected = new Matrix4();
        rows.forEach((r, i) => {
          const rz = new Matrix4().makeRotationZ(
              r.theta + (r.kind === "R" ? q[i] : 0),
            ),
            tz = new Matrix4().makeTranslation(
              0,
              0,
              r.d + (r.kind === "P" ? q[i] : 0),
            ),
            tx = new Matrix4().makeTranslation(r.a, 0, 0),
            rx = new Matrix4().makeRotationX(r.alpha);
          (convention === "standard"
            ? [rz, tz, tx, rx]
            : [tx, rx, rz, tz]
          ).forEach((t) => expected.multiply(t));
        });
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++)
            expect(actual.matrix[i][j]).toBeCloseTo(
              expected.elements[4 * j + i],
              11,
            );
      }
    const row = [{ a: 1, alpha: 0, d: 0.4, theta: 0, kind: "R" as const }];
    expect(dhChain(row, [Math.PI / 2], "standard").tip).toEqual(
      expect.arrayContaining([
        expect.closeTo(0),
        expect.closeTo(1),
        expect.closeTo(0.4),
      ]),
    );
    expect(dhChain(row, [Math.PI / 2], "modified").tip).toEqual([1, 0, 0.4]);
  });
  it("agrees between POE and carried-frame kinematics for all six mechanisms", () => {
    for (const model of mechanismIds)
      for (let n = 0; n < 30; n++) {
        const q = mechanisms[model].home.map(
          (x, i) => x + Math.sin(n * 0.31 + i),
        );
        const a = productOfExponentials(model, q).matrix,
          b = serialKinematics(model, q);
        for (let i = 0; i < 3; i++) {
          expect(a[i][3]).toBeCloseTo(b.tip[i], 10);
          for (let j = 0; j < 3; j++)
            expect(a[i][j]).toBeCloseTo(b.rotation[i][j], 10);
        }
      }
    const poe = productOfExponentials("planar2", [0, Math.PI / 2]);
    [0, -1.2, 0].forEach((x, i) =>
      expect(poe.screws[1].v[i]).toBeCloseTo(x, 12),
    );
    expect(poe.matrix[0][3]).toBeCloseTo(1.2);
    expect(poe.matrix[1][3]).toBeCloseTo(0.8);
  });
  it("separates position reach, requested orientation and every planar orientation", () => {
    const s = { ...initialWorkspace(), x: 2.2, y: 0, phi: Math.PI };
    expect(workspace(s)).toMatchObject({
      reachable: true,
      oriented: false,
      dexterous: false,
    });
    expect(workspace({ ...s, phi: 0 }).oriented).toBe(true);
    expect(workspace({ ...s, x: 1 }).dexterous).toBe(true);
    // A large final link produces an additional inner dexterous component.
    expect(workspace({ ...s, tool: 1, x: 0 }).dexterous).toBe(true);
    for (let n = 0; n < 30; n++) {
      const t = { ...initialWorkspace(), x: n / 10, y: 0.1 };
      const all = Array.from(
        { length: 720 },
        (_, i) => workspace({ ...t, phi: (i * Math.PI) / 360 }).oriented,
      );
      expect(workspace(t).dexterous).toBe(all.every(Boolean));
      for (const q of workspace(t).branches) {
        const wrist = fk({ q1: q[0], q2: q[1], l1: t.l1, l2: t.l2 }).tip;
        expect(
          wrist[0] + t.tool * Math.cos(q.reduce((a, b) => a + b, 0)),
        ).toBeCloseTo(t.x, 9);
        expect(
          wrist[1] + t.tool * Math.sin(q.reduce((a, b) => a + b, 0)),
        ).toBeCloseTo(t.y, 9);
      }
    }
  });
  it("checks derivative and endpoint conditions independently for both path spaces", () => {
    for (const space of ["joint", "cartesian"] as const) {
      const s = { ...initialPlan(), space },
        h = 1e-5;
      for (const u of [0.2, 0.5, 0.8]) {
        const r = planSample(s, u),
          a = planSample(s, u - h / s.duration),
          b = planSample(s, u + h / s.duration);
        if (!r.valid || !a.valid || !b.valid) throw Error("Expected valid");
        for (let i = 0; i < 2; i++) {
          expect((b.q[i] - a.q[i]) / (2 * h)).toBeCloseTo(r.qd[i], 6);
          expect((b.qd[i] - a.qd[i]) / (2 * h)).toBeCloseTo(r.qdd[i], 6);
          expect((b.tip[i] - a.tip[i]) / (2 * h)).toBeCloseTo(r.velocity[i], 6);
        }
      }
      for (const u of [0, 1]) {
        const r = planSample(s, u);
        if (!r.valid) throw Error("Expected valid endpoint");
        expect(Math.hypot(...r.qd)).toBeCloseTo(0, 10);
        expect(Math.hypot(...r.qdd)).toBeCloseTo(0, 10);
      }
      const a = validatePlan(s),
        b = validatePlan({ ...s, duration: 2 * s.duration });
      expect(b.peakRate).toBeCloseTo(a.peakRate / 2, 9);
      expect(b.peakAcceleration).toBeCloseTo(a.peakAcceleration / 4, 9);
    }
  });
  it("exposes invalid intermediate waypoints and distinguishes geometry from timing", () => {
    const s = initialPlan();
    s.end = [Math.PI, 0.7];
    expect(
      validatePlan({ ...s, space: "cartesian" }).failures.some((f) =>
        f.issue.includes("Unreachable"),
      ),
    ).toBe(true);
    expect(validatePlan({ ...s, duration: 10 }).passed).toBe(true);
    expect(
      validatePlan({ ...s, duration: 0.1 }).failures.some((f) =>
        f.issue.includes("rate"),
      ),
    ).toBe(true);
    expect(
      validatePlan({ ...s, jointLimit: 0.5 }).failures.some((f) =>
        f.issue.includes("position"),
      ),
    ).toBe(true);
    const obstacle = { x: 0.5, y: 0, radius: 0.1, enabled: true };
    const hit = planSample({ ...s, obstacle }, 0);
    expect(hit.valid && hit.collision).toBe(true);
    expect(() => planSample({ ...s, duration: 0 }, 0)).toThrow();
    expect(() => dhChain(initialDH(), [0], "standard")).toThrow();
  });
});
