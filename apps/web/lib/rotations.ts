import { identity3, multiply3, matrixResidual } from "./transforms";
import {
  mul3,
  norm3,
  determinant3,
  transpose3,
  type Vec3,
  type Mat3,
} from "./spatial";
/** Quaternion ordering is [x,y,z,w]; angles are radians, vectors are columns. */
export type Quat = [number, number, number, number];
export type EulerOrder = "XYZ" | "XZY" | "YXZ" | "YZX" | "ZXY" | "ZYX";
export const quaternionNorm = (q: Quat) => Math.hypot(...q);
export function normalizeQuaternion(q: Quat): Quat {
  const n = quaternionNorm(q);
  if (n < 1e-12 || !Number.isFinite(n))
    throw new RangeError("Quaternion norm must be finite and nonzero");
  return q.map((x) => x / n) as Quat;
}
export function axisRotation(axis: "X" | "Y" | "Z", q: number): Mat3 {
  const c = Math.cos(q),
    s = Math.sin(q);
  return axis === "X"
    ? [
        [1, 0, 0],
        [0, c, -s],
        [0, s, c],
      ]
    : axis === "Y"
      ? [
          [c, 0, s],
          [0, 1, 0],
          [-s, 0, c],
        ]
      : [
          [c, -s, 0],
          [s, c, 0],
          [0, 0, 1],
        ];
}
export function eulerSequence(
  angles: Vec3,
  order: EulerOrder,
  convention: "extrinsic" | "intrinsic",
  progress = 1,
) {
  let r = identity3();
  const stages = [r],
    used: Vec3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const axis = order[i] as "X" | "Y" | "Z",
      index = axis === "X" ? 0 : axis === "Y" ? 1 : 2,
      q = angles[index] * Math.max(0, Math.min(1, progress * 3 - i));
    used[index] = q;
    const step = axisRotation(axis, q);
    r = convention === "extrinsic" ? multiply3(step, r) : multiply3(r, step);
    stages.push(r);
  }
  return { rotation: r, stages, used };
}
export function quaternionFromAxis(axis: Vec3, angle: number): Quat {
  const n = norm3(axis);
  if (n < 1e-12) throw new RangeError("Axis must be nonzero");
  const k = Math.sin(angle / 2) / n;
  return [axis[0] * k, axis[1] * k, axis[2] * k, Math.cos(angle / 2)];
}
export function quaternionMatrix(raw: Quat): Mat3 {
  const [x, y, z, w] = normalizeQuaternion(raw);
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
  ];
}
export function matrixQuaternion(a: Mat3): Quat {
  if (
    Math.abs(determinant3(a) - 1) > 1e-6 ||
    matrixResidual(multiply3(transpose3(a), a), identity3()) > 1e-6
  )
    throw new RangeError("Quaternion conversion requires a proper rotation");
  const trace = a[0][0] + a[1][1] + a[2][2];
  let x: number, y: number, z: number, w: number;
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    w = s / 4;
    x = (a[2][1] - a[1][2]) / s;
    y = (a[0][2] - a[2][0]) / s;
    z = (a[1][0] - a[0][1]) / s;
  } else if (a[0][0] > a[1][1] && a[0][0] > a[2][2]) {
    const s = Math.sqrt(1 + a[0][0] - a[1][1] - a[2][2]) * 2;
    w = (a[2][1] - a[1][2]) / s;
    x = s / 4;
    y = (a[0][1] + a[1][0]) / s;
    z = (a[0][2] + a[2][0]) / s;
  } else if (a[1][1] > a[2][2]) {
    const s = Math.sqrt(1 + a[1][1] - a[0][0] - a[2][2]) * 2;
    w = (a[0][2] - a[2][0]) / s;
    x = (a[0][1] + a[1][0]) / s;
    y = s / 4;
    z = (a[1][2] + a[2][1]) / s;
  } else {
    const s = Math.sqrt(1 + a[2][2] - a[0][0] - a[1][1]) * 2;
    w = (a[1][0] - a[0][1]) / s;
    x = (a[0][2] + a[2][0]) / s;
    y = (a[1][2] + a[2][1]) / s;
    z = s / 4;
  }
  return normalizeQuaternion([x, y, z, w]);
}
export function quaternionAxisAngle(q: Quat) {
  let a = normalizeQuaternion(q);
  if (a[3] < 0) a = a.map((x) => -x) as Quat;
  const angle = 2 * Math.acos(Math.max(-1, Math.min(1, a[3]))),
    n = Math.hypot(a[0], a[1], a[2]);
  return {
    axis:
      n < 1e-10
        ? ([1, 0, 0] as Vec3)
        : ([a[0] / n, a[1] / n, a[2] / n] as Vec3),
    angle,
    axisUnique: n >= 1e-10,
  };
}
export function quaternionDistance(a: Quat, b: Quat) {
  const h = hemisphere(a, b);
  return (
    4 *
    Math.atan2(
      Math.hypot(...h.a.map((x, i) => x - h.b[i])),
      Math.hypot(...h.a.map((x, i) => x + h.b[i])),
    )
  );
}
function hemisphere(a: Quat, b: Quat) {
  a = normalizeQuaternion(a);
  b = normalizeQuaternion(b);
  let dot = a.reduce((s, x, i) => s + x * b[i], 0);
  const flipped = dot < 0;
  if (flipped) {
    b = b.map((x) => -x) as Quat;
    dot = -dot;
  }
  return { a, b, dot: Math.min(1, dot), flipped };
}
export function nlerp(a: Quat, b: Quat, u: number): Quat {
  const h = hemisphere(a, b);
  return normalizeQuaternion(
    h.a.map((x, i) => (1 - u) * x + u * h.b[i]) as Quat,
  );
}
export function slerp(a: Quat, b: Quat, u: number): Quat {
  const h = hemisphere(a, b);
  if (h.dot > 0.999999) return nlerp(h.a, h.b, u);
  const theta = Math.acos(h.dot),
    sin = Math.sin(theta);
  return normalizeQuaternion(
    h.a.map(
      (x, i) =>
        (Math.sin((1 - u) * theta) * x + Math.sin(u * theta) * h.b[i]) / sin,
    ) as Quat,
  );
}
export function interpolationRates(a: Quat, b: Quat, u: number) {
  const lo = Math.max(0, u - 1e-4),
    hi = Math.min(1, u + 1e-4);
  return {
    slerp: quaternionDistance(a, b),
    nlerp: quaternionDistance(nlerp(a, b, lo), nlerp(a, b, hi)) / (hi - lo),
    flipped: hemisphere(a, b).flipped,
  };
}
export function gimbalAxes(roll: number, pitch: number, yaw: number) {
  const rz = axisRotation("Z", yaw),
    rzy = multiply3(rz, axisRotation("Y", pitch));
  const outer: Vec3 = [0, 0, 1],
    middle = mul3(rz, [0, 1, 0]),
    inner = mul3(rzy, [1, 0, 0]);
  return {
    outer,
    middle,
    inner,
    rotation: multiply3(rzy, axisRotation("X", roll)),
    rateMatrix: [0, 1, 2].map((i) => [outer[i], middle[i], inner[i]]),
    rank: Math.abs(Math.cos(pitch)) < 1e-8 ? 2 : 3,
  };
}
export function multiplyRect(a: number[][], b: number[][]): number[][] {
  if (!a.length || !b.length || a[0].length !== b.length)
    throw new RangeError(
      `Incompatible dimensions: ${a.length}×${a[0]?.length || 0} cannot multiply ${b.length}×${b[0]?.length || 0}`,
    );
  return a.map((row) =>
    b[0].map((_, j) => row.reduce((sum, x, k) => sum + x * b[k][j], 0)),
  );
}

/** One ZYX Euler representative; at gimbal lock choose roll=0 and report ambiguity. */
export function matrixEulerZYX(r: Mat3) {
  const pitch = Math.asin(Math.max(-1, Math.min(1, -r[2][0]))),
    singular = Math.abs(Math.cos(pitch)) < 1e-8;
  return {
    angles: [
      singular ? 0 : Math.atan2(r[2][1], r[2][2]),
      pitch,
      singular ? Math.atan2(-r[0][1], r[1][1]) : Math.atan2(r[1][0], r[0][0]),
    ] as Vec3,
    singular,
  };
}
