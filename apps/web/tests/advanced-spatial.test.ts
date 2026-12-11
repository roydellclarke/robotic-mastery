import { describe, it, expect } from "vitest";
import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import {
  eulerSequence,
  quaternionFromAxis,
  quaternionMatrix,
  matrixQuaternion,
  quaternionDistance,
  normalizeQuaternion,
  quaternionNorm,
  slerp,
  nlerp,
  interpolationRates,
  multiplyRect,
  matrixEulerZYX,
  type EulerOrder,
  type Quat,
} from "../lib/rotations";
import {
  initialAdvanced,
  evaluateAdvanced,
  sampleAdvanced,
  advancedIds,
  advancedChallenge,
  emptyAdvancedNotebook,
  loadAdvancedNotebook,
} from "../lib/advanced-spatial";
import { matrixResidual, multiply3, identity3 } from "../lib/transforms";
import {
  determinant3,
  dot3,
  norm3,
  sub3,
  mul3,
  type Vec3,
} from "../lib/spatial";
import { fk } from "../lib/math";
const close = (a: number[], b: number[], digits = 10) =>
  a.forEach((x, i) => expect(x).toBeCloseTo(b[i], digits));
describe("Euler sequences, quaternion conventions and gimbals", () => {
  it("agrees with independent Three intrinsic matrices for every order and with reversed extrinsic application order", () => {
    for (const order of [
      "XYZ",
      "XZY",
      "YXZ",
      "YZX",
      "ZXY",
      "ZYX",
    ] as EulerOrder[])
      for (let i = 0; i < 40; i++) {
        const angles: Vec3 = [i * 0.13 - 0.9, i * 0.073 - 0.7, i * 0.19 - 1];
        const r = eulerSequence(angles, order, "intrinsic").rotation,
          three = new Matrix4().makeRotationFromEuler(
            new Euler(...angles, order),
          );
        for (let row = 0; row < 3; row++)
          for (let col = 0; col < 3; col++)
            expect(r[row][col]).toBeCloseTo(three.elements[col * 4 + row], 12);
        const other = eulerSequence(
          angles,
          order.split("").reverse().join("") as EulerOrder,
          "extrinsic",
        ).rotation;
        expect(matrixResidual(r, other)).toBeLessThan(1e-12);
      }
  });
  it("makes order noncommutativity and intermediate stages observable", () => {
    const s = {
      ...initialAdvanced(),
      angles: [Math.PI / 2, Math.PI / 2, 0] as Vec3,
      point: [0, 1, 0] as Vec3,
    };
    const a = evaluateAdvanced("euler-order", s, 1),
      b = evaluateAdvanced("euler-order", { ...s, order: "YXZ" }, 1);
    close(mul3(a.rotation!, s.point), [1, 0, 0]);
    close(mul3(b.rotation!, s.point), [0, 0, 1]);
    close(
      mul3(evaluateAdvanced("euler-order", s, 1 / 3).rotation!, s.point),
      [0, 0, 1],
    );
    expect(a.planned.stages).toHaveLength(4);
  });
  it("gimbal rate axes align at pitch ±90° while the body remains a proper rotation", () => {
    for (const sign of [-1, 1]) {
      const s = {
        ...initialAdvanced(),
        angles: [0.3, (sign * Math.PI) / 2, 0.7] as Vec3,
      };
      const m = evaluateAdvanced("gimbal-lock", s, 0);
      expect(m.gimbal.rank).toBe(2);
      expect(Math.abs(dot3(m.gimbal.outer, m.gimbal.inner))).toBeCloseTo(1, 12);
      expect(m.det).toBeCloseTo(1, 12);
      const next = {
        ...s,
        angles: [
          s.angles[0] + sign * 0.1,
          s.angles[1],
          s.angles[2] + 0.1,
        ] as Vec3,
      };
      expect(
        matrixResidual(
          m.rotation!,
          evaluateAdvanced("gimbal-lock", next, 0).rotation!,
        ),
      ).toBeLessThan(1e-12);
    }
    expect(
      evaluateAdvanced(
        "gimbal-lock",
        { ...initialAdvanced(), angles: [0, (89 * Math.PI) / 180, 0] },
        0,
      ).gimbal.rank,
    ).toBe(3);
  });
  it("normalizes nonzero quaternions, rejects zero and improper matrices, and respects sign equivalence", () => {
    expect(normalizeQuaternion([0, 0, 0, 2])).toEqual([0, 0, 0, 1]);
    expect(() => normalizeQuaternion([0, 0, 0, 0])).toThrow();
    expect(() =>
      matrixQuaternion([
        [-1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ]),
    ).toThrow();
    for (let i = 0; i < 100; i++) {
      const q = quaternionFromAxis([1, 0.5, -0.3], i * 0.071),
        neg = q.map((x) => -x) as Quat;
      expect(quaternionNorm(q)).toBeCloseTo(1, 12);
      expect(matrixResidual(quaternionMatrix(q), quaternionMatrix(neg))).toBe(
        0,
      );
      expect(quaternionDistance(q, neg)).toBeCloseTo(0, 12);
      const r = quaternionMatrix(q),
        converted = matrixQuaternion(r);
      expect(quaternionDistance(q, converted)).toBeLessThan(1e-12);
      const three = new Matrix4().makeRotationFromQuaternion(
        new Quaternion(...q),
      );
      for (let row = 0; row < 3; row++)
        for (let col = 0; col < 3; col++)
          expect(r[row][col]).toBeCloseTo(three.elements[col * 4 + row], 12);
    }
  });
  it("converts equivalent ZYX Euler representatives including the nonunique gimbal cases", () => {
    for (const pitch of [-Math.PI / 2, -0.7, 0, 0.8, Math.PI / 2]) {
      const r = eulerSequence([0.4, pitch, -0.8], "XYZ", "extrinsic").rotation,
        converted = matrixEulerZYX(r);
      expect(
        matrixResidual(
          r,
          eulerSequence(converted.angles, "XYZ", "extrinsic").rotation,
        ),
      ).toBeLessThan(1e-10);
    }
  });
  it("does not apply an invalid quaternion orientation before explicit normalization", () => {
    const s = {
      ...initialAdvanced(),
      source: "quaternion" as const,
      q: [0, 0, 1, 1] as Quat,
    };
    const invalid = evaluateAdvanced("quaternion", s, 0);
    expect(invalid.rotation).toBeNull();
    expect(invalid.point).toBeNull();
    expect(invalid.error).toContain("Normalize");
    const valid = evaluateAdvanced(
      "quaternion",
      { ...s, q: normalizeQuaternion(s.q) },
      0,
    );
    close(mul3(valid.rotation!, [1, 0, 0]), [0, 1, 0]);
    expect(valid.signEquivalence).toBe(0);
  });
});
describe("shortest-path quaternion interpolation", () => {
  it("SLERP meets endpoints and advances equal orientation angles for uniform parameter increments", () => {
    const a: Quat = [0, 0, 0, 1],
      b = quaternionFromAxis([0, 0, 1], (2 * Math.PI) / 3);
    expect(quaternionDistance(slerp(a, b, 0), a)).toBeLessThan(1e-12);
    expect(quaternionDistance(slerp(a, b, 1), b)).toBeLessThan(1e-12);
    for (let i = 0; i < 10; i++) {
      expect(
        quaternionDistance(slerp(a, b, i / 10), slerp(a, b, (i + 1) / 10)),
      ).toBeCloseTo((2 * Math.PI) / 3 / 10, 11);
      expect(quaternionNorm(slerp(a, b, i / 10))).toBeCloseTo(1, 12);
    }
  });
  it("NLERP differs away from the midpoint and has a varying parameter rate", () => {
    const a: Quat = [0, 0, 0, 1],
      b = quaternionFromAxis([0, 0, 1], (2 * Math.PI) / 3),
      expected =
        2 *
        Math.atan2(
          Math.sin(Math.PI / 3) * 0.25,
          0.75 + 0.25 * Math.cos(Math.PI / 3),
        );
    expect(quaternionDistance(a, nlerp(a, b, 0.25))).toBeCloseTo(expected, 12);
    expect(quaternionDistance(a, slerp(a, b, 0.25))).toBeCloseTo(
      Math.PI / 6,
      12,
    );
    const first = interpolationRates(a, b, 0.1),
      middle = interpolationRates(a, b, 0.5);
    expect(first.slerp).toBeCloseTo(middle.slerp, 12);
    expect(Math.abs(first.nlerp - middle.nlerp)).toBeGreaterThan(0.1);
  });
  it("handles equivalent sign-reversed and nearly identical endpoints without a spurious full turn", () => {
    const a = quaternionFromAxis([1, 0.2, 0.3], 0.4),
      b = quaternionFromAxis([0, 0, 1], 1),
      negative = b.map((x) => -x) as Quat;
    for (const u of [0, 0.1, 0.5, 0.9, 1]) {
      expect(
        quaternionDistance(slerp(a, b, u), slerp(a, negative, u)),
      ).toBeLessThan(1e-12);
      expect(
        quaternionDistance(slerp(a, a.map((x) => -x) as Quat, u), a),
      ).toBeLessThan(1e-12);
      expect(
        quaternionNorm(
          slerp(a, quaternionFromAxis([1, 0.2, 0.3], 0.40000001), u),
        ),
      ).toBeCloseTo(1, 12);
    }
  });
});
describe("homogeneous representation and frame composition", () => {
  it("includes translation for points but excludes it for directions", () => {
    const s = {
      ...initialAdvanced(),
      translation: [1, 2, 3] as Vec3,
      point: [0, 1, 0] as Vec3,
    };
    close(evaluateAdvanced("homogeneous-coordinates", s, 0).point!, [1, 3, 3]);
    close(
      evaluateAdvanced("homogeneous-coordinates", { ...s, w: 0 }, 0).point!,
      [0, 1, 0],
    );
  });
  it("animates the actual homogeneous pose and preserves the point/direction bookkeeping coordinate", () => {
    const s = {
      ...initialAdvanced(),
      angles: [0, 0, Math.PI / 2] as Vec3,
      point: [1, 0, 0] as Vec3,
    };
    close(evaluateAdvanced("homogeneous-transform", s, 0).point!, [1, 0, 0]);
    close(evaluateAdvanced("homogeneous-transform", s, 1).point!, [1, 1, 0]);
    close(
      evaluateAdvanced("homogeneous-transform", { ...s, w: 0 }, 1).point!,
      [0, 1, 0],
    );
    const m = evaluateAdvanced("homogeneous-transform", s, 0.5),
      t = new Matrix4().set(...(m.matrix.flat() as Parameters<Matrix4["set"]>));
    close(new Vector3(...s.point).applyMatrix4(t).toArray(), m.point!);
  });
  it("a rectangular map works once, loses the extra coordinate and cannot directly chain; restoring the row keeps geometry unchanged", () => {
    const s = { ...initialAdvanced(), angles: [0, 0, Math.PI / 2] as Vec3 };
    const square = evaluateAdvanced("homogeneous-row", s, 0),
      rect = evaluateAdvanced("homogeneous-row", { ...s, bottomRow: false }, 0);
    expect(rect.row.single).toHaveLength(2);
    expect(square.row.single).toHaveLength(3);
    close(
      rect.row.single.map((x) => x[0]),
      square.row.single.slice(0, 2).map((x) => x[0]),
    );
    expect(rect.row.canChain).toBe(false);
    expect(rect.row.chain).toBeNull();
    expect(() => multiplyRect(rect.row.first, rect.row.second)).toThrow(
      "Incompatible dimensions",
    );
    expect(square.row.canChain).toBe(true);
    expect(square.row.chainedPoint![2][0]).toBe(1);
  });
  it("frame composition agrees with sequential mapping and independent homogeneous products for arbitrary 3D relative poses", () => {
    for (let i = 0; i < 100; i++) {
      const s = {
        ...initialAdvanced(),
        angles: [i * 0.07, -i * 0.11, i * 0.13] as Vec3,
        angles2: [i * 0.09, i * 0.17, -i * 0.03] as Vec3,
        translation: [Math.sin(i), 0.2, 0.6] as Vec3,
        translation2: [0.8, Math.cos(i), -0.3] as Vec3,
      };
      const m = evaluateAdvanced("composition", s, 0);
      const one = add(mul3(m.r2, s.point), m.p12),
        sequential = add(mul3(m.r1, one), m.p1);
      close(sequential, m.compositionPoint);
      const product = multiplyRect(m.t01, m.t12);
      expect(matrixResidual(product, m.t02)).toBeLessThan(1e-12);
    }
  });
  it("fixed-link 2R extension matches the existing FK and preserves both link lengths", () => {
    for (let i = 0; i < 100; i++) {
      const s = {
        ...initialAdvanced(),
        robot: true,
        angles: [0, 0, i * 0.07] as Vec3,
        angles2: [0, 0, -i * 0.13] as Vec3,
      };
      const m = evaluateAdvanced("composition", s, 0),
        reference = fk({
          q1: s.angles[2],
          q2: s.angles2[2],
          l1: s.lengths[0],
          l2: s.lengths[1],
        });
      close(m.combinedP, reference.tip);
      expect(norm3(m.p1)).toBeCloseTo(s.lengths[0], 12);
      expect(norm3(sub3(m.combinedP, m.p1))).toBeCloseTo(s.lengths[1], 12);
    }
  });
  it("planned assessment states are valid, finite and retained independently of current simulation state", () => {
    for (const lab of advancedIds) {
      const q = advancedChallenge(lab, 2);
      expect(Number.isFinite(q.expected)).toBe(true);
      const book = emptyAdvancedNotebook();
      book.attempts.push({
        lab,
        kind: "transfer",
        passed: true,
        answer: q.expected,
        expected: q.expected,
        state: q.state,
        progress: q.progress,
        at: 100,
      });
      expect(loadAdvancedNotebook(JSON.stringify(book)).attempts).toHaveLength(
        1,
      );
    }
    expect(loadAdvancedNotebook("broken")).toEqual(emptyAdvancedNotebook());
  });
});
function add(a: Vec3, b: Vec3): Vec3 {
  return a.map((x, i) => x + b[i]) as Vec3;
}
