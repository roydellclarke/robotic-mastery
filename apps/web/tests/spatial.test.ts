import { describe, it, expect } from "vitest";
import { Euler, Matrix4, Vector3 } from "three";
import {
  spatialInitial,
  evaluateSpatial,
  spatialRotation,
  worldToLocal,
  localToWorld,
  sub3,
  norm3,
  cross3,
  determinant3,
  animatedSpatial,
  advanceLabTime,
  loadSpatialNotebook,
  emptySpatialNotebook,
  type Vec3,
} from "../lib/spatial";
const close = (actual: number[], expected: number[]) =>
  actual.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 10));
describe("spatial foundations mathematical invariants", () => {
  it("known rotated-frame example reconstructs the unchanged world point", () => {
    const s = { ...spatialInitial(), yaw: Math.PI / 2 },
      m = evaluateSpatial("coordinates", s);
    close(m.local, [1, -1, 0.5]);
    close(m.worldPoint, [2, 1, 0.5]);
    close(m.roundTrip, [2, 1, 0.5]);
    expect(m.roundTripError).toBeLessThan(1e-12);
  });
  it("moving origin onto the point gives zero local coordinates at arbitrary orientations", () => {
    for (let i = 0; i < 100; i++) {
      const s = {
        ...spatialInitial(),
        translation: [2, 1, 0.5] as Vec3,
        roll: i * 0.13,
        pitch: i * 0.17,
        yaw: i * 0.23,
      };
      const m = evaluateSpatial("frame-change", s);
      close(m.local, [0, 0, 0]);
      close(m.worldPoint, [2, 1, 0.5]);
    }
  });
  it("round trips arbitrary points through moving 3D frames while preserving displacement norm", () => {
    for (let i = 0; i < 150; i++) {
      const s = {
        ...spatialInitial(),
        roll: i * 0.17,
        pitch: i * 0.11,
        yaw: i * 0.071,
        translation: [Math.sin(i), Math.cos(i), i * 0.01] as Vec3,
      };
      const r = spatialRotation(s),
        p: [number, number, number] = [
          i * 0.02 - 1,
          0.4 - i * 0.01,
          Math.sin(i * 0.13),
        ];
      const local = worldToLocal(p, r, s.translation);
      close(localToWorld(local, r, s.translation), p);
      expect(norm3(local)).toBeCloseTo(norm3(sub3(p, s.translation)), 10);
      expect(determinant3(r)).toBeCloseTo(1, 12);
    }
  });
  it("cross order reverses the normal without changing the basis, while reflection reverses handedness", () => {
    for (let i = 0; i < 100; i++) {
      const s = {
        ...spatialInitial(),
        roll: i * 0.07,
        pitch: i * 0.11,
        yaw: i * 0.13,
      };
      const a = evaluateSpatial("handedness", s),
        b = evaluateSpatial("handedness", { ...s, reverse: true }),
        c = evaluateSpatial("handedness", { ...s, reflect: true });
      close(
        b.product,
        a.product.map((v) => -v),
      );
      expect(b.determinant).toBeCloseTo(1, 12);
      expect(c.determinant).toBeCloseTo(-1, 12);
      close(c.lengths, [1, 1, 1]);
      close(c.dots, [0, 0, 0]);
      close(
        c.product,
        c.columns[2].map((v) => -v),
      );
    }
  });
  it("centre-pivot rotation leaves centre fixed; world-pivot rotation physically moves it", () => {
    const s = { ...spatialInitial(), yaw: Math.PI / 2 };
    close(evaluateSpatial("pose", s).centre, [3, 1, 0.5]);
    close(
      evaluateSpatial("pose", { ...s, pivot: "world" }).centre,
      [-1, 3, 0.5],
    );
    close(evaluateSpatial("pose", { ...s, pivot: "world" }).local, [0, 0, 0]);
  });
  it("numerical rotations agree with independently constructed Three Euler transforms and preserve rigid corner distances", () => {
    for (let i = 0; i < 100; i++) {
      const s = {
          ...spatialInitial(),
          roll: i * 0.11,
          pitch: i * 0.07,
          yaw: i * 0.13,
          pivot: "world" as const,
        },
        m = evaluateSpatial("pose", s);
      const r = new Matrix4().makeRotationFromEuler(
        new Euler(s.roll, s.pitch, s.yaw, "ZYX"),
      );
      const expected = new Vector3(3, 1, 0.5).applyMatrix4(r);
      close(m.centre, expected.toArray());
      const matrix = new Matrix4().set(
        ...(m.matrix.flat() as Parameters<Matrix4["set"]>),
      );
      const a = new Vector3(0.45, 0.3, 0.2),
        b = new Vector3(-0.45, -0.3, -0.2);
      expect(
        a
          .clone()
          .applyMatrix4(matrix)
          .distanceTo(b.clone().applyMatrix4(matrix)),
      ).toBeCloseTo(a.distanceTo(b), 12);
      close(new Vector3().applyMatrix4(matrix).toArray(), m.centre);
    }
  });
  it("rotation does not move the zero displacement and transpose need not invert a shear", () => {
    close(
      worldToLocal([1, 2, 3], spatialRotation(spatialInitial()), [1, 2, 3]),
      [0, 0, 0],
    );
    expect(
      determinant3([
        [1, 1, 0],
        [0, 1, 0],
        [0, 0, 1],
      ]),
    ).toBe(1);
    close(cross3([1, 0, 0], [0, 1, 0]), [0, 0, 1]);
  });
  it("clock advances by elapsed time rather than frame count, and scrubbing derives the same state", () => {
    let fast = 0,
      slow = 0;
    for (let i = 0; i < 240; i++) fast = advanceLabTime(fast, 1 / 60, 1);
    for (let i = 0; i < 120; i++) slow = advanceLabTime(slow, 1 / 30, 1);
    expect(fast).toBeCloseTo(0.5, 12);
    expect(slow).toBeCloseTo(fast, 12);
    expect(advanceLabTime(0, 4, 2)).toBe(1);
    expect(advanceLabTime(0.5, 8, 1)).toBe(1);
    expect(animatedSpatial(spatialInitial(), 1).yaw).toBeCloseTo(
      Math.PI / 2,
      12,
    );
    close(
      evaluateSpatial("coordinates", animatedSpatial(spatialInitial(), 1))
        .worldPoint,
      [2, 1, 0.5],
    );
  });
});
describe("additive spatial evidence persistence", () => {
  it("recovers corrupt records and validates complete snapshots without reading or replacing existing progress keys", () => {
    expect(loadSpatialNotebook("bad")).toEqual(emptySpatialNotebook());
    const a = {
      lab: "coordinates",
      kind: "prediction",
      passed: false,
      at: 100,
      note: "coordinate confusion",
      snapshot: spatialInitial(),
    };
    const p = loadSpatialNotebook(
      JSON.stringify({
        version: 1,
        attempts: [a, { ...a, snapshot: { point: [2, 1, 0.5] } }],
        notes: { coordinates: "Saved explanation" },
        code: { coordinates: "assert roundtrip()" },
        bookmarks: ["coordinates", "unknown"],
      }),
    );
    expect(p.attempts).toHaveLength(1);
    expect(p.attempts[0].note).toBe("coordinate confusion");
    expect(p.notes.coordinates).toBe("Saved explanation");
    expect(p.bookmarks).toEqual(["coordinates"]);
  });
});
