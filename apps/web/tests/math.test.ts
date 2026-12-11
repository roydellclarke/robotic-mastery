import { describe, it, expect } from "vitest";
import { fk, ik, jacobian, rotationZ, radians } from "../lib/math";
describe("robotics conventions and kinematics", () => {
  it("converts degrees to radians", () =>
    expect(radians(180)).toBeCloseTo(Math.PI, 12));
  it("matches straight and right-angle known configurations", () => {
    expect(fk({ q1: 0, q2: 0, l1: 2, l2: 1 }).tip).toEqual([3, 0, 0]);
    const p = fk({ q1: Math.PI / 2, q2: -Math.PI / 2, l1: 2, l2: 1 }).tip;
    expect(p[0]).toBeCloseTo(1);
    expect(p[1]).toBeCloseTo(2);
  });
  it("rotation preserves orthonormal axes and determinant +1 over many angles", () => {
    for (let i = -180; i <= 180; i += 3) {
      const r = rotationZ(radians(i));
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3; k++)
          expect(r[j].reduce((s, v, n) => s + v * r[k][n], 0)).toBeCloseTo(
            j === k ? 1 : 0,
            12,
          );
      expect(r[0][0] * r[1][1] - r[0][1] * r[1][0]).toBeCloseTo(1, 12);
    }
  });
  it("both IK branches reconstruct reachable positions", () => {
    for (let i = 1; i < 100; i++) {
      const s = { q1: i * 0.17, q2: i * 0.11, l1: 1.5, l2: 1 };
      const p = fk(s).tip;
      for (const solution of ik(p[0], p[1], s.l1, s.l2)) {
        const out = fk(solution).tip;
        expect(out[0]).toBeCloseTo(p[0], 9);
        expect(out[1]).toBeCloseTo(p[1], 9);
      }
    }
  });
  it("rejects unreachable targets and invalid links", () => {
    expect(() => ik(4, 0, 1, 1)).toThrow("unreachable");
    expect(() => ik(0, 0, 2, 1)).toThrow("unreachable");
    expect(() => ik(1, 1, 0, 1)).toThrow("positive");
  });
  it("Jacobian agrees with central differences", () => {
    for (let i = 0; i < 50; i++) {
      const s = { q1: i * 0.13, q2: i * 0.21, l1: 1.5, l2: 0.7 },
        j = jacobian(s),
        h = 1e-6;
      for (const [k, key] of (["q1", "q2"] as const).entries()) {
        const p = fk({ ...s, [key]: s[key] + h }).tip,
          m = fk({ ...s, [key]: s[key] - h }).tip;
        for (let row = 0; row < 2; row++)
          expect((p[row] - m[row]) / (2 * h)).toBeCloseTo(j[row][k], 7);
      }
    }
  });
  it("straight arm is geometrically singular", () => {
    const j = jacobian({ q1: 0.4, q2: 0, l1: 1.5, l2: 1 });
    expect(j[0][0] * j[1][1] - j[0][1] * j[1][0]).toBeCloseTo(0, 12);
  });
  it("homogeneous matrix maps tool origin to rendered tip and is invertible", () => {
    for (let i = 0; i < 50; i++) {
      const { matrix: t, tip } = fk({
        q1: i * 0.1,
        q2: i * 0.2,
        l1: 1.3,
        l2: 0.8,
      });
      expect(t.slice(0, 3).map((r) => r[3])).toEqual(tip);
      const r = t.slice(0, 3).map((row) => row.slice(0, 3));
      const inv = r[0].map((_, j) => [
        ...r.map((row) => row[j]),
        -r.reduce((s, row, k) => s + row[j] * tip[k], 0),
      ]);
      inv.push([0, 0, 0, 1]);
      for (let a = 0; a < 4; a++)
        for (let b = 0; b < 4; b++)
          expect(t[a].reduce((s, v, k) => s + v * inv[k][b], 0)).toBeCloseTo(
            a === b ? 1 : 0,
            10,
          );
    }
  });
});

import { framePose } from "../lib/math";
import { Object3D, Matrix4, Euler, Vector3 } from "three";
describe("rendering and numerical state parity", () => {
  it("hierarchical rendered arm matches FK at 100 configurations", () => {
    for (let i = 0; i < 100; i++) {
      const state = { q1: i * 0.19, q2: i * 0.23, l1: 0.2 + i * 0.02, l2: 1 };
      const base = new Object3D(),
        elbow = new Object3D(),
        tool = new Object3D();
      base.rotation.z = state.q1;
      elbow.position.x = state.l1;
      elbow.rotation.z = state.q2;
      tool.position.x = state.l2;
      base.add(elbow);
      elbow.add(tool);
      base.updateMatrixWorld(true);
      const p = tool.getWorldPosition(new Vector3());
      const expected = fk(state).tip;
      expect(p.x).toBeCloseTo(expected[0], 10);
      expect(p.y).toBeCloseTo(expected[1], 10);
    }
  });
  it("3D frame matrix matches Three ZYX convention and preserves SO(3)", () => {
    for (let i = 0; i < 100; i++) {
      const s = {
        roll: i * 0.13,
        pitch: i * 0.17,
        yaw: i * 0.21,
        x: 0.8,
        y: 0.5,
        z: 0.4,
      };
      const { matrix: m } = framePose(s);
      const rendered = new Matrix4().makeRotationFromEuler(
        new Euler(s.roll, s.pitch, s.yaw, "ZYX"),
      );
      rendered.setPosition(s.x, s.y, s.z);
      for (let row = 0; row < 4; row++)
        for (let col = 0; col < 4; col++)
          expect(rendered.elements[col * 4 + row]).toBeCloseTo(m[row][col], 12);
      expect(rendered.determinant()).toBeCloseTo(1, 12);
      for (let row = 0; row < 3; row++)
        for (let col = 0; col < 3; col++)
          expect(
            m[row].slice(0, 3).reduce((sum, v, k) => sum + v * m[col][k], 0),
          ).toBeCloseTo(row === col ? 1 : 0, 12);
    }
  });
});
