import { serialKinematics, type Mechanism } from "./engineering";
import { multiply3, identity3 } from "./transforms";
import { matrixQuaternion } from "./rotations";
import {
  mul3,
  transpose3,
  sub3,
  norm3,
  scale3,
  type Mat3,
  type Vec3,
} from "./spatial";
export type PoseTask = { position: Vec3; rotation: Mat3 };
/** Principal world rotation vector log(R_target R_current^T), norm in [0,pi].
 * The pi cut has nonunique sign; it is not an Euler-coordinate singularity. */
export function rotationLog(r: Mat3): Vec3 {
  let q = matrixQuaternion(r);
  if (q[3] < 0) q = q.map((x) => -x) as typeof q;
  const n = Math.hypot(q[0], q[1], q[2]);
  if (n < 1e-12) return [0, 0, 0];
  return scale3(q.slice(0, 3) as Vec3, (2 * Math.atan2(n, q[3])) / n);
}
function skew(e: Vec3): Mat3 {
  return [
    [0, -e[2], e[1]],
    [e[2], 0, -e[0]],
    [-e[1], e[0], 0],
  ];
}
/** SO(3) right-Jacobian inverse. Series near zero avoids cancellation. */
export function rightLogInverse(e: Vec3) {
  const theta = norm3(e),
    k = skew(e),
    k2 = multiply3(k, k),
    coefficient =
      theta < 1e-4
        ? 1 / 12 + theta ** 2 / 720
        : (1 - theta / (2 * Math.tan(theta / 2))) / theta ** 2;
  return identity3().map((r, i) =>
    r.map((x, j) => x + 0.5 * k[i][j] + coefficient * k2[i][j]),
  );
}
/** Pivoted solve for a finite square system up to 6x6; null means singular. */
export function solveDense(matrix: number[][], b: number[]) {
  const n = matrix.length;
  if (
    n < 1 ||
    n > 6 ||
    b.length !== n ||
    !b.every(Number.isFinite) ||
    matrix.some((r) => r.length !== n || !r.every(Number.isFinite))
  )
    throw new RangeError("Finite square system up to 6x6 required");
  const a = matrix.map((r, i) => [...r, b[i]]),
    tolerance = 1e-13 * Math.max(1, ...matrix.flat().map(Math.abs));
  for (let j = 0; j < n; j++) {
    let pivot = j;
    for (let i = j + 1; i < n; i++)
      if (Math.abs(a[i][j]) > Math.abs(a[pivot][j])) pivot = i;
    if (Math.abs(a[pivot][j]) < tolerance) return null;
    [a[j], a[pivot]] = [a[pivot], a[j]];
    const divisor = a[j][j];
    for (let k = j; k <= n; k++) a[j][k] /= divisor;
    for (let i = 0; i < n; i++)
      if (i !== j) {
        const scale = a[i][j];
        for (let k = j; k <= n; k++) a[i][k] -= scale * a[j][k];
      }
  }
  return a.map((r) => r[n]);
}
/** Finite-error task Jacobian: e(q+dq)=e(q)-A dq+O(norm(dq)^2).
 * Current geometric angular columns need the SO(3) log correction away from zero.
 * orientationScale is a declared length in m/rad, not a hidden unit conversion. */
export function poseResidual(
  model: Mechanism,
  q: number[],
  target: PoseTask,
  orientationScale = 0.5,
) {
  if (
    !Number.isFinite(orientationScale) ||
    orientationScale <= 0 ||
    !target.position.every(Number.isFinite)
  )
    throw new RangeError(
      "Finite task with positive orientation length scale required",
    );
  const m = serialKinematics(model, q),
    position = sub3(target.position, m.tip),
    orientation = rotationLog(
      multiply3(target.rotation, transpose3(m.rotation)),
    ),
    logMap = rightLogInverse(orientation),
    angular = m.angular.map((c) => mul3(logMap, c));
  return {
    position,
    orientation,
    positionError: norm3(position),
    orientationError: norm3(orientation),
    residual: [...position, ...scale3(orientation, orientationScale)],
    jacobian: [
      ...m.jacobian,
      ...[0, 1, 2].map((i) => angular.map((c) => c[i] * orientationScale)),
    ],
  };
}
export type PoseIKSettings = {
  damping: number;
  orientationScale: number;
  jointLimit: number;
  iterations: number;
};
export const initialPoseSettings = (): PoseIKSettings => ({
  damping: 0.02,
  orientationScale: 0.5,
  jointLimit: Math.PI,
  iterations: 100,
});
export function poseIK(
  model: Mechanism,
  start: number[],
  target: PoseTask,
  s = initialPoseSettings(),
) {
  if (
    ![s.damping, s.orientationScale, s.jointLimit, s.iterations].every(
      Number.isFinite,
    ) ||
    s.damping <= 0 ||
    s.orientationScale <= 0 ||
    s.jointLimit <= 0 ||
    !Number.isInteger(s.iterations) ||
    s.iterations < 1 ||
    s.iterations > 300
  )
    throw new RangeError("Invalid pose solver settings");
  if (start.some((x) => Math.abs(x) > s.jointLimit))
    throw new RangeError("Initial joints exceed the declared limit");
  let q = [...start];
  const rows: {
    q: number[];
    positionError: number;
    orientationError: number;
    cost: number;
    step: number;
    status: string;
  }[] = [];
  for (let n = 0; n <= s.iterations; n++) {
    const r = poseResidual(model, q, target, s.orientationScale),
      cost = Math.hypot(...r.residual),
      row = {
        q: [...q],
        positionError: r.positionError,
        orientationError: r.orientationError,
        cost,
        step: 0,
        status: "iterating",
      };
    rows.push(row);
    if (r.positionError < 1e-5 && r.orientationError < 1e-5) {
      row.status = "converged";
      break;
    }
    if (n === s.iterations) {
      row.status = "iteration limit";
      break;
    }
    const a = r.jacobian,
      gram = a.map((u) =>
        a.map((v) => u.reduce((sum, x, i) => sum + x * v[i], 0)),
      ),
      weights = solveDense(
        gram.map((u, i) => u.map((x, j) => x + (i === j ? s.damping ** 2 : 0))),
        r.residual,
      );
    if (!weights) {
      row.status = "linear solve failed";
      break;
    }
    const delta = q.map((_, i) =>
        a.reduce((sum, u, k) => sum + u[i] * weights[k], 0),
      ),
      length = Math.hypot(...delta),
      bounded = delta.map(
        (x) => x * Math.min(1, 0.2 / Math.max(length, 1e-12)),
      );
    let accepted = false;
    for (let alpha = 1; alpha >= 1 / 128; alpha /= 2) {
      const next = q.map((x, i) =>
          Math.max(
            -s.jointLimit,
            Math.min(s.jointLimit, x + alpha * bounded[i]),
          ),
        ),
        trial = poseResidual(model, next, target, s.orientationScale);
      if (Math.hypot(...trial.residual) < cost - 1e-12) {
        q = next;
        row.step = alpha;
        accepted = true;
        break;
      }
    }
    if (!accepted) {
      row.status = "stalled: no improving bounded step";
      break;
    }
  }
  return rows;
}
/** R=Rz(yaw)Ry(pitch)Rx(roll). Euler rates are not angular velocity.
 * Returns null rate map at cos(pitch)=0 rather than invented finite rates. */
export function analyticalEulerJacobian(model: Mechanism, q: number[]) {
  const m = serialKinematics(model, q),
    r = m.rotation,
    pitch = Math.atan2(-r[2][0], Math.hypot(r[0][0], r[1][0])),
    yaw = Math.atan2(r[1][0], r[0][0]),
    roll = Math.atan2(r[2][1], r[2][2]),
    cp = Math.cos(pitch),
    e = [
      [Math.cos(yaw) * cp, -Math.sin(yaw), 0],
      [Math.sin(yaw) * cp, Math.cos(yaw), 0],
      [-Math.sin(pitch), 0, 1],
    ];
  const columns =
    Math.abs(cp) < 1e-7 ? null : m.angular.map((c) => solveDense(e, c)!);
  return {
    angles: [roll, pitch, yaw] as Vec3,
    rateMatrix: e,
    cosPitch: cp,
    analytical: columns
      ? [...m.jacobian, ...[0, 1, 2].map((i) => columns.map((c) => c[i]))]
      : null,
    geometric: m.geometric,
  };
}
