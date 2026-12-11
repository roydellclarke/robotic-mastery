import { describe, it, expect } from "vitest";
import { Euler, Matrix3, Matrix4, Vector3, Vector4 } from "three";
import {
  evaluateTransform,
  initialTransform,
  identity3,
  inverse3,
  multiply3,
  matrixResidual,
  sampleTransform,
  transformIds,
  transformChallenge,
  loadTransformNotebook,
  emptyTransformNotebook,
} from "../lib/transforms";
import { mul3, norm3, sub3, transpose3, type Vec3 } from "../lib/spatial";
const close = (a: number[], b: number[], precision = 10) =>
  a.forEach((x, i) => expect(x).toBeCloseTo(b[i], precision));
describe("linear and affine spatial laboratory mathematics", () => {
  it("applies basis columns as signed weights and fixes zero for arbitrary linear maps", () => {
    for (let i = 0; i < 150; i++) {
      const s = initialTransform();
      s.matrix = [
        [1, Math.sin(i), 0.3],
        [0.2, 1, Math.cos(i)],
        [0, 0.1, 1],
      ];
      s.point = [Math.sin(i * 0.1), -0.5, 0.8];
      const m = evaluateTransform("linear", s);
      close(m.origin, [0, 0, 0]);
      const sum = m.weights.reduce(
        (a, b) => a.map((x, j) => x + b[j]) as Vec3,
        [0, 0, 0] as Vec3,
      );
      close(sum, m.output);
      close(mul3(m.a, [0, 0, 0]), [0, 0, 0]);
    }
  });
  it("general inverse agrees with Three and identifies collapsed maps", () => {
    for (let i = 0; i < 100; i++) {
      const a = [
          [1, 0.2 * Math.sin(i), 0.3],
          [0.1, 1, 0.2 * Math.cos(i)],
          [0, 0.1, 1],
        ],
        inverse = inverse3(a)!;
      expect(matrixResidual(multiply3(inverse, a), identity3())).toBeLessThan(
        1e-12,
      );
      const three = new Matrix3()
        .set(...(a.flat() as Parameters<Matrix3["set"]>))
        .invert();
      const v = new Vector3(0.3, -0.7, 1).applyMatrix3(three);
      close(mul3(inverse, [0.3, -0.7, 1]), v.toArray());
    }
    expect(
      inverse3([
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 0],
      ]),
    ).toBeNull();
    const m = evaluateTransform("linear", {
      ...initialTransform(),
      matrix: [
        [1, 0, 0],
        [0, 0, 0],
        [0, 0, 1],
      ],
    });
    expect(m.axisAngle).toBeNull();
    expect(m.roundTripError).toBeNull();
  });
  it("rotations match the documented independent Euler convention and preserve lengths", () => {
    for (let i = 0; i < 100; i++) {
      const s = {
        ...initialTransform(),
        roll: i * 0.13,
        pitch: i * 0.071,
        yaw: -i * 0.17,
      };
      const m = evaluateTransform("rotation", s),
        r = new Matrix4().makeRotationFromEuler(
          new Euler(s.roll, s.pitch, s.yaw, "ZYX"),
        );
      close(new Vector3(...s.point).applyMatrix4(r).toArray(), m.output);
      expect(m.properRotation).toBe(true);
      expect(m.det).toBeCloseTo(1, 12);
      expect(m.pointLengthAfter).toBeCloseTo(m.pointLengthBefore, 12);
      expect(m.axisAngle).toBeCloseTo(Math.PI / 2, 12);
    }
  });
  it("translation agrees with homogeneous point multiplication while moving zero", () => {
    const s = { ...initialTransform(), translation: [1, -0.5, 0.2] as Vec3 };
    const m = evaluateTransform("translation", s);
    close(m.output, [2, 0, 0.45]);
    close(m.origin, s.translation);
    close(m.lengths, [1, 1, 1]);
    expect(m.volume).toBe(1);
    const matrix = new Matrix4().set(
      ...(m.matrix4.flat() as Parameters<Matrix4["set"]>),
    );
    close(new Vector3(...s.point).applyMatrix4(matrix).toArray(), m.output);
    close(new Vector4(1, 2, 3, 0).applyMatrix4(matrix).toArray(), [1, 2, 3, 0]);
  });
  it("uniform scaling preserves angles and scales area/volume while nonuniform scaling changes diagonal angles", () => {
    const uniform = evaluateTransform("scaling", {
      ...initialTransform(),
      scale: [2, 2, 2],
    });
    expect(uniform.volume).toBe(8);
    expect(uniform.areaXY).toBe(4);
    expect(uniform.pointLengthAfter / uniform.pointLengthBefore).toBeCloseTo(
      2,
      12,
    );
    expect(uniform.diagonalAngle).toBeCloseTo(Math.PI / 3, 12);
    const mixed = evaluateTransform("scaling", {
      ...initialTransform(),
      scale: [2, 1, 1],
    });
    expect(mixed.axisAngle).toBeCloseTo(Math.PI / 2, 12);
    expect(mixed.diagonalAngle).toBeCloseTo(Math.acos(0.8), 12);
    expect(mixed.properRotation).toBe(false);
  });
  it("upper-triangular shear preserves volume without preserving rigid shape", () => {
    for (let i = 0; i < 100; i++) {
      const m = evaluateTransform("shear", {
        ...initialTransform(),
        shear: [0.1 + i * 0.01, -0.3, 0.4],
      });
      expect(m.det).toBeCloseTo(1, 12);
      expect(m.volume).toBeCloseTo(1, 12);
      expect(m.orthogonality).toBeGreaterThan(0);
      expect(m.properRotation).toBe(false);
    }
    const m = evaluateTransform("shear", {
      ...initialTransform(),
      shear: [1, 0, 0],
    });
    expect(m.lengths[1]).toBeCloseTo(Math.SQRT2, 12);
    expect(m.axisAngle).toBeCloseTo(Math.PI / 4, 12);
    close(m.origin, [0, 0, 0]);
  });
  it("single-plane reflections preserve geometry but reverse handedness before and after proper rotations", () => {
    for (const plane of ["XY", "XZ", "YZ"] as const) {
      for (let i = 0; i < 20; i++) {
        const s = {
          ...initialTransform(),
          plane,
          yaw: i * 0.13,
          pitch: i * 0.17,
        };
        const m = evaluateTransform("reflection", s);
        expect(m.det).toBeCloseTo(-1, 12);
        expect(m.orthogonality).toBeLessThan(1e-12);
        expect(m.pointLengthAfter).toBeCloseTo(m.pointLengthBefore, 12);
        expect(m.properRotation).toBe(false);
        expect(
          evaluateTransform("reflection", { ...s, properComparison: true }).det,
        ).toBeCloseTo(1, 12);
      }
    }
  });
  it("column selection is visual inspection and cannot change the map; a unit weight selects the corresponding column", () => {
    const s = {
      ...initialTransform(),
      yaw: Math.PI / 2,
      point: [1, 0, 0] as Vec3,
    };
    const a = evaluateTransform("columns", s),
      b = evaluateTransform("columns", { ...s, column: 2 });
    close(a.output, a.columns[0]);
    close(a.output, b.output);
    close(a.output, [0, 1, 0]);
  });
  it("transpose returns a rotated point but does not invert a shear; displayed reverse geometry agrees with the applied matrix", () => {
    const s = {
      ...initialTransform(),
      yaw: 1.1,
      point: [1, 0, 0] as Vec3,
      undoTranspose: true,
    };
    const good = evaluateTransform("orthogonality", s);
    expect(good.transposeError).toBeLessThan(1e-12);
    const bad = evaluateTransform("orthogonality", {
      ...s,
      compareShear: true,
    });
    close(bad.transposeResult, [1, 0.8, 0]);
    expect(bad.transposeError).toBeCloseTo(0.8, 12);
    expect(bad.roundTripError).toBeLessThan(1e-12);
    expect(bad.det).toBeCloseTo(1, 12);
    const matrix = new Matrix4().set(
      ...(bad.matrix4.flat() as Parameters<Matrix4["set"]>),
    );
    close(
      new Vector3(...s.point).applyMatrix4(matrix).toArray(),
      bad.displayPoint,
    );
    close(bad.displayPoint, bad.transposeResult);
  });
  it("timeline sampling matches its named mathematical intervention and preserves the starting state", () => {
    for (const lab of transformIds) {
      const s = initialTransform(),
        copy = structuredClone(s);
      expect(sampleTransform(lab, s, 0)).toEqual(s);
      const end = sampleTransform(lab, s, 1);
      expect(s).toEqual(copy);
      expect(Number.isFinite(evaluateTransform(lab, end).det)).toBe(true);
    }
    expect(
      sampleTransform("translation", initialTransform(), 1).translation[0],
    ).toBe(2);
    expect(sampleTransform("shear", initialTransform(), 1).shear[0]).toBe(1);
    expect(sampleTransform("rotation", initialTransform(), 1).yaw).toBeCloseTo(
      Math.PI / 2,
      12,
    );
  });
  it("assessment cases carry valid actual model states and survive notebook recovery without trusting corrupt records", () => {
    for (const lab of transformIds)
      for (let seed = 0; seed < 15; seed++) {
        const q = transformChallenge(lab, seed);
        expect(Number.isFinite(q.expected)).toBe(true);
        const book = emptyTransformNotebook();
        book.attempts.push({
          lab,
          kind: "transfer",
          passed: true,
          at: 100,
          answer: q.expected,
          expected: q.expected,
          state: q.state,
        });
        const restored = loadTransformNotebook(JSON.stringify(book));
        expect(restored.attempts).toHaveLength(1);
      }
    expect(loadTransformNotebook("bad")).toEqual(emptyTransformNotebook());
    expect(
      loadTransformNotebook(
        JSON.stringify({
          version: 1,
          attempts: [
            {
              lab: "linear",
              kind: "transfer",
              passed: true,
              at: 1,
              answer: 1,
              expected: 1,
              state: {},
            },
          ],
        }),
      ).attempts,
    ).toEqual([]);
  });
});
