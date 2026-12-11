import { framePose } from "./math";
export type Vec3 = [number, number, number];
export type Mat3 = number[][];
export type SpatialLab = "coordinates" | "handedness" | "pose" | "frame-change";
export type SpatialState = {
  translation: Vec3;
  roll: number;
  pitch: number;
  yaw: number;
  point: Vec3;
  pivot: "centre" | "world";
  reflect: boolean;
  reverse: boolean;
};
export const spatialInitial = (): SpatialState => ({
  translation: [1, 0, 0],
  roll: 0,
  pitch: 0,
  yaw: 0,
  point: [2, 1, 0.5],
  pivot: "centre",
  reflect: false,
  reverse: false,
});
export const add3 = (a: Vec3, b: Vec3): Vec3 =>
  a.map((x, i) => x + b[i]) as Vec3;
export const sub3 = (a: Vec3, b: Vec3): Vec3 =>
  a.map((x, i) => x - b[i]) as Vec3;
export const scale3 = (a: Vec3, k: number): Vec3 => a.map((x) => x * k) as Vec3;
export const dot3 = (a: Vec3, b: Vec3) =>
  a.reduce((sum, x, i) => sum + x * b[i], 0);
export const cross3 = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const norm3 = (a: Vec3) => Math.hypot(...a);
export const transpose3 = (a: Mat3): Mat3 =>
  a[0].map((_, i) => a.map((row) => row[i]));
export const mul3 = (a: Mat3, v: Vec3): Vec3 =>
  a.map((row) => dot3(row as Vec3, v)) as Vec3;
export const column3 = (a: Mat3, i: number): Vec3 =>
  a.map((row) => row[i]) as Vec3;
export const determinant3 = (a: Mat3) =>
  dot3(column3(a, 0), cross3(column3(a, 1), column3(a, 2)));
export function spatialRotation(
  s: Pick<SpatialState, "roll" | "pitch" | "yaw">,
): Mat3 {
  return framePose({ ...s, x: 0, y: 0, z: 0 })
    .matrix.slice(0, 3)
    .map((row) => row.slice(0, 3));
}
export const worldToLocal = (point: Vec3, r: Mat3, origin: Vec3) =>
  mul3(transpose3(r), sub3(point, origin));
export const localToWorld = (point: Vec3, r: Mat3, origin: Vec3) =>
  add3(mul3(r, point), origin);
export function evaluateSpatial(lab: SpatialLab, s: SpatialState) {
  const rotation = spatialRotation(s),
    basis = rotation.map((row) =>
      row.map((v, j) =>
        s.reflect && lab === "handedness" && j === 0 ? -v : v,
      ),
    );
  const columns = [0, 1, 2].map((i) => column3(basis, i));
  const centre =
    lab === "pose"
      ? s.pivot === "centre"
        ? add3(s.point, s.translation)
        : mul3(rotation, add3(s.point, s.translation))
      : s.point;
  const frameOrigin =
    lab === "pose"
      ? centre
      : lab === "handedness"
        ? ([0, 0, 0] as Vec3)
        : s.translation;
  const worldPoint = lab === "pose" ? centre : ([...s.point] as Vec3);
  const local = worldToLocal(worldPoint, basis, frameOrigin),
    roundTrip = localToWorld(local, basis, frameOrigin);
  const matrix = basis
    .map((row, i) => [...row, frameOrigin[i]])
    .concat([[0, 0, 0, 1]]);
  const product = s.reverse
    ? cross3(columns[1], columns[0])
    : cross3(columns[0], columns[1]);
  return {
    rotation,
    basis,
    columns,
    local,
    roundTrip,
    centre,
    frameOrigin,
    matrix,
    product,
    determinant: determinant3(basis),
    lengths: columns.map(norm3),
    dots: [
      dot3(columns[0], columns[1]),
      dot3(columns[0], columns[2]),
      dot3(columns[1], columns[2]),
    ],
    roundTripError: norm3(sub3(roundTrip, worldPoint)),
    worldPoint,
    displacement: sub3(centre, add3(s.point, s.translation)),
  };
}
export function animatedSpatial(
  base: SpatialState,
  time: number,
): SpatialState {
  return {
    ...base,
    yaw: Math.atan2(
      Math.sin(base.yaw + (time * Math.PI) / 2),
      Math.cos(base.yaw + (time * Math.PI) / 2),
    ),
  };
}
export type SpatialAttempt = {
  lab: SpatialLab;
  kind: "prediction" | "transfer" | "diagnosis";
  passed: boolean;
  at: number;
  note: string;
  snapshot: SpatialState;
};
export type SpatialNotebook = {
  version: 1;
  attempts: SpatialAttempt[];
  notes: Partial<Record<SpatialLab, string>>;
  code: Partial<Record<SpatialLab, string>>;
  bookmarks: SpatialLab[];
};
export const spatialStorageKey = "academy-spatial-v1";
export const emptySpatialNotebook = (): SpatialNotebook => ({
  version: 1,
  attempts: [],
  notes: {},
  code: {},
  bookmarks: [],
});
export const spatialIds: SpatialLab[] = [
  "coordinates",
  "handedness",
  "pose",
  "frame-change",
];
export function loadSpatialNotebook(raw: string | null): SpatialNotebook {
  const out = emptySpatialNotebook();
  try {
    const v = JSON.parse(raw || "null");
    if (v?.version !== 1) return out;
    if (Array.isArray(v.attempts))
      out.attempts = v.attempts.filter(
        (a: SpatialAttempt) =>
          a &&
          spatialIds.includes(a.lab) &&
          ["prediction", "transfer", "diagnosis"].includes(a.kind) &&
          typeof a.passed === "boolean" &&
          Number.isFinite(a.at) &&
          typeof a.note === "string" &&
          isSpatialState(a.snapshot),
      );
    for (const lab of spatialIds) {
      if (typeof v.notes?.[lab] === "string")
        out.notes[lab] = v.notes[lab].slice(0, 20000);
      if (typeof v.code?.[lab] === "string")
        out.code[lab] = v.code[lab].slice(0, 16000);
    }
    if (Array.isArray(v.bookmarks))
      out.bookmarks = spatialIds.filter((k) => v.bookmarks.includes(k));
  } catch {}
  return out;
}

export function advanceLabTime(
  time: number,
  elapsedSeconds: number,
  speed: number,
) {
  return Math.max(0, Math.min(1, time + (elapsedSeconds * speed) / 8));
}
export function isSpatialState(value: unknown): value is SpatialState {
  if (!value || typeof value !== "object") return false;
  const s = value as SpatialState;
  const vector = (v: unknown) =>
    Array.isArray(v) &&
    v.length === 3 &&
    v.every((x) => typeof x === "number" && Number.isFinite(x));
  return (
    vector(s.translation) &&
    vector(s.point) &&
    [s.roll, s.pitch, s.yaw].every(
      (x) => typeof x === "number" && Number.isFinite(x),
    ) &&
    ["centre", "world"].includes(s.pivot) &&
    typeof s.reflect === "boolean" &&
    typeof s.reverse === "boolean"
  );
}
