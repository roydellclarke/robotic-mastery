import {
  add3,
  sub3,
  scale3,
  cross3,
  dot3,
  norm3,
  mul3,
  type Vec3,
  type Mat3,
} from "./spatial";
import { identity3, multiply3 } from "./transforms";
import { axisRotation } from "./rotations";
export const mechanismIds = [
  "revolute",
  "prismatic",
  "planar2",
  "rrp",
  "serial3",
  "six-axis",
] as const;
export type Mechanism = (typeof mechanismIds)[number];
export type Joint = { kind: "R" | "P"; axis: "X" | "Y" | "Z"; offset: Vec3 };
export const mechanisms: Record<
  Mechanism,
  { title: string; joints: Joint[]; home: number[] }
> = {
  revolute: {
    title: "Revolute joint",
    joints: [{ kind: "R", axis: "Z", offset: [2, 0, 0] }],
    home: [Math.PI / 4],
  },
  prismatic: {
    title: "Prismatic joint",
    joints: [{ kind: "P", axis: "Z", offset: [0.8, 0, 0] }],
    home: [0.6],
  },
  planar2: {
    title: "Two-revolute planar arm",
    joints: [
      { kind: "R", axis: "Z", offset: [1.2, 0, 0] },
      { kind: "R", axis: "Z", offset: [0.8, 0, 0] },
    ],
    home: [0.6, 0.8],
  },
  rrp: {
    title: "RRP robot",
    joints: [
      { kind: "R", axis: "Z", offset: [1.2, 0, 0] },
      { kind: "R", axis: "Z", offset: [0.8, 0, 0] },
      { kind: "P", axis: "Z", offset: [0, 0, 0.2] },
    ],
    home: [0.6, 0.8, 0.5],
  },
  serial3: {
    title: "Spatial three-revolute arm",
    joints: [
      { kind: "R", axis: "Z", offset: [0, 0, 0.6] },
      { kind: "R", axis: "Y", offset: [1.2, 0, 0] },
      { kind: "R", axis: "Y", offset: [0.8, 0, 0] },
    ],
    home: [0.4, -0.5, 1],
  },
  "six-axis": {
    title: "Six-axis articulated arm",
    joints: [
      { kind: "R", axis: "Z", offset: [0, 0, 0.6] },
      { kind: "R", axis: "Y", offset: [1, 0, 0] },
      { kind: "R", axis: "Y", offset: [0.8, 0, 0] },
      { kind: "R", axis: "X", offset: [0.3, 0, 0] },
      { kind: "R", axis: "Y", offset: [0.2, 0, 0] },
      { kind: "R", axis: "X", offset: [0.2, 0, 0] },
    ],
    home: [0.4, -0.5, 1, 0.3, 0.4, -0.2],
  },
};
const axes: Record<Joint["axis"], Vec3> = {
  X: [1, 0, 0],
  Y: [0, 1, 0],
  Z: [0, 0, 1],
};
export function serialKinematics(
  model: Mechanism,
  q: number[],
  qd: number[] = q.map(() => 0),
  qdd: number[] = q.map(() => 0),
) {
  const defs = mechanisms[model].joints;
  if (
    [q, qd, qdd].some(
      (a) => a.length !== defs.length || !a.every(Number.isFinite),
    )
  )
    throw new RangeError(
      "Joint arrays must match the mechanism and contain finite SI values.",
    );
  let p: Vec3 = [0, 0, 0],
    r = identity3();
  const joints = defs.map((j, i) => {
    const origin = [...p] as Vec3,
      axis = mul3(r, axes[j.axis]);
    if (j.kind === "R") r = multiply3(r, axisRotation(j.axis, q[i]));
    else p = add3(p, scale3(axis, q[i]));
    const sliderEnd = [...p] as Vec3;
    p = add3(p, mul3(r, j.offset));
    return {
      origin,
      axis,
      end: [...p] as Vec3,
      basis: r.map((row) => [...row]),
      sliderEnd,
      kind: j.kind,
      length: norm3(j.offset),
    };
  });
  const columns = joints.map((j) =>
    j.kind === "R" ? cross3(j.axis, sub3(p, j.origin)) : j.axis,
  );
  const angular = joints.map((j) =>
    j.kind === "R" ? j.axis : ([0, 0, 0] as Vec3),
  );
  const sum = (cols: Vec3[], rates: number[]) =>
    cols.reduce((v, c, i) => add3(v, scale3(c, rates[i])), [0, 0, 0] as Vec3);
  const velocity = sum(columns, qd),
    omega = sum(angular, qd);
  const derivativeColumns = joints.map((j, i) => {
    const omegaBefore = sum(angular.slice(0, i), qd),
      axisDot = cross3(omegaBefore, j.axis);
    const originV = joints
      .slice(0, i)
      .reduce(
        (v, k, h) =>
          add3(
            v,
            scale3(
              k.kind === "R"
                ? cross3(k.axis, sub3(j.origin, k.origin))
                : k.axis,
              qd[h],
            ),
          ),
        [0, 0, 0] as Vec3,
      );
    return j.kind === "P"
      ? axisDot
      : add3(
          cross3(axisDot, sub3(p, j.origin)),
          cross3(j.axis, sub3(velocity, originV)),
        );
  });
  const accelerationDriven = sum(columns, qdd),
    accelerationConvective = sum(derivativeColumns, qd);
  return {
    joints,
    tip: p,
    rotation: r,
    columns,
    angular,
    velocity,
    omega,
    derivativeColumns,
    accelerationDriven,
    accelerationConvective,
    acceleration: add3(accelerationDriven, accelerationConvective),
    jacobian: [0, 1, 2].map((i) => columns.map((c) => c[i])),
    geometric: [0, 1, 2]
      .map((i) => columns.map((c) => c[i]))
      .concat([0, 1, 2].map((i) => angular.map((c) => c[i]))),
  };
}
export function finiteColumn(
  model: Mechanism,
  q: number[],
  joint: number,
  h: number,
) {
  if (!Number.isFinite(h) || h <= 0 || joint < 0 || joint >= q.length)
    throw new RangeError("Use a positive perturbation and valid joint.");
  const perturbed = [...q];
  perturbed[joint] += h;
  const a = serialKinematics(model, q),
    b = serialKinematics(model, perturbed);
  return {
    original: a.tip,
    perturbed: b.tip,
    estimate: scale3(sub3(b.tip, a.tip), 1 / h),
    analytic: a.columns[joint],
    error: norm3(sub3(scale3(sub3(b.tip, a.tip), 1 / h), a.columns[joint])),
  };
}
/** Jacobi eigenvectors for a real symmetric 2x2 or 3x3 matrix; columns of vectors are eigenvectors. */
export function symmetricEigen(input: number[][]) {
  const n = input.length;
  if (
    n < 1 ||
    n > 3 ||
    input.some((r) => r.length !== n || !r.every(Number.isFinite))
  )
    throw new RangeError("Expected a finite symmetric matrix up to 3x3.");
  const a = input.map((r) => [...r]),
    v = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => +(i === j)),
    );
  for (let iter = 0; iter < 80; iter++) {
    let p = 0,
      q = 0,
      max = 0;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        if (Math.abs(a[i][j]) > max) {
          max = Math.abs(a[i][j]);
          p = i;
          q = j;
        }
    if (max < 1e-14 * Math.max(1, ...a.map((r, i) => Math.abs(r[i])))) break;
    const theta = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]),
      c = Math.cos(theta),
      s = Math.sin(theta);
    const app = a[p][p],
      aqq = a[q][q],
      apq = a[p][q];
    for (let k = 0; k < n; k++)
      if (k !== p && k !== q) {
        const kp = a[k][p],
          kq = a[k][q];
        a[k][p] = a[p][k] = c * kp - s * kq;
        a[k][q] = a[q][k] = s * kp + c * kq;
      }
    a[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
    a[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
    a[p][q] = a[q][p] = 0;
    for (let k = 0; k < n; k++) {
      const vp = v[k][p],
        vq = v[k][q];
      v[k][p] = c * vp - s * vq;
      v[k][q] = s * vp + c * vq;
    }
  }
  const indices = Array.from({ length: n }, (_, i) => i).sort(
    (i, j) => a[j][j] - a[i][i],
  );
  return {
    values: indices.map((i) => a[i][i]),
    vectors: indices.map((i) => v.map((row) => row[i])),
  };
}
export function singularSystem(j: number[][]) {
  const gram = j.map((a) =>
      j.map((b) => a.reduce((s, x, k) => s + x * b[k], 0)),
    ),
    eig = symmetricEigen(gram),
    values = eig.values.map((x) => Math.sqrt(Math.max(0, x))),
    tol = Math.max(1e-10, values[0] * 1e-8),
    rank = values.filter((x) => x > tol).length;
  return {
    values,
    directions: eig.vectors,
    rank,
    condition: rank < j.length ? Infinity : values[0] / values.at(-1)!,
    tolerance: tol,
  };
}
export function differentialIK(
  j: number[][],
  desired: number[],
  method: "inverse" | "pseudoinverse" | "damped",
  damping: number,
) {
  if (
    desired.length !== j.length ||
    !desired.every(Number.isFinite) ||
    !Number.isFinite(damping) ||
    damping < 0
  )
    throw new RangeError("Invalid target velocity or damping.");
  const sv = singularSystem(j),
    n = j[0].length;
  if (method === "inverse" && (j.length !== n || sv.rank !== n))
    return {
      rates: null,
      achieved: desired.map(() => 0),
      residual: [...desired],
      error: "A direct inverse requires a full-rank square Jacobian.",
      sv,
    };
  const rates = Array(n).fill(0) as number[];
  sv.values.forEach((sigma, i) => {
    if (sigma <= sv.tolerance && !(method === "damped" && damping > 0)) return;
    const u = sv.directions[i],
      den = sigma * sigma + (method === "damped" ? damping * damping : 0);
    if (den === 0) return;
    const weight = u.reduce((s, x, k) => s + x * desired[k], 0) / den;
    for (let c = 0; c < n; c++)
      rates[c] += j.reduce((s, row, k) => s + row[c] * u[k], 0) * weight;
  });
  const achieved = j.map((row) => row.reduce((s, x, k) => s + x * rates[k], 0)),
    residual = desired.map((x, i) => x - achieved[i]);
  return { rates, achieved, residual, error: "", sv };
}
export function ikTrace(
  model: Mechanism,
  start: number[],
  target: Vec3,
  damping = 0.1,
  maxIterations = 50,
) {
  let q = [...start];
  const rows: {
    q: number[];
    tip: Vec3;
    error: number;
    delta: number[];
    step: number;
    status: string;
  }[] = [];
  for (let i = 0; i <= maxIterations; i++) {
    const m = serialKinematics(model, q),
      e = sub3(target, m.tip),
      error = norm3(e),
      row = {
        q: [...q],
        tip: m.tip,
        error,
        delta: q.map(() => 0),
        step: 0,
        status: error < 1e-5 ? "converged" : "iterating",
      };
    rows.push(row);
    if (error < 1e-5) break;
    if (i === maxIterations) {
      row.status = "iteration limit";
      break;
    }
    const solve = differentialIK(m.jacobian, e, "damped", damping),
      raw = solve.rates!;
    const mag = Math.hypot(...raw),
      delta = raw.map((x) => x * Math.min(1, 0.25 / Math.max(mag, 1e-15)));
    row.delta = delta;
    let accepted = false;
    for (let alpha = 1; alpha >= 1 / 128; alpha /= 2) {
      const next = q.map((x, k) => x + alpha * delta[k]),
        nextError = norm3(sub3(target, serialKinematics(model, next).tip));
      if (nextError < error - 1e-12) {
        q = next;
        row.step = alpha;
        accepted = true;
        break;
      }
    }
    if (!accepted) {
      row.status = "stalled: no error-reducing step";
      break;
    }
  }
  return rows;
}
export function forceMapping(
  model: Mechanism,
  q: number[],
  qd: number[],
  force: Vec3,
) {
  const m = serialKinematics(model, q, qd),
    torques = m.columns.map((c) => dot3(c, force));
  return {
    torques,
    cartesianPower: dot3(force, m.velocity),
    jointPower: torques.reduce((s, t, i) => s + t * qd[i], 0),
  };
}
export function singleDifferential(
  length: number,
  q: number,
  qd: number,
  qdd: number,
  h: number,
) {
  const x = length * Math.cos(q),
    y = length * Math.sin(q),
    jx = -y,
    jy = x,
    hx = -x,
    hy = -y;
  return {
    x,
    y,
    jx,
    jy,
    hx,
    hy,
    vx: jx * qd,
    vy: jy * qd,
    ax: jx * qdd + hx * qd * qd,
    ay: jy * qdd + hy * qd * qd,
    secant: (length * Math.cos(q + h) - x) / h,
    tangent: jx,
  };
}
export const engineeringIds = [
  ...mechanismIds,
  "derivative",
  "partial",
  "chain",
  "second-order",
  ...Array.from({ length: 12 }, (_, i) => `j${i + 1}`),
] as const;
export type EngineeringLab = string;
export function labMechanism(lab: string): Mechanism {
  return mechanismIds.includes(lab as Mechanism)
    ? (lab as Mechanism)
    : lab === "j9"
      ? "serial3"
      : ["partial", "j5", "j6", "j7", "j8", "j10", "j11", "j12"].includes(lab)
        ? "planar2"
        : "revolute";
}
/** Euler integration of the recomputed 2R differential-IK command, with bounded angular increments. */
export function differentialMotion(
  start: number[],
  desired: number[],
  method: "inverse" | "pseudoinverse" | "damped",
  damping: number,
  time: number,
) {
  let q = [...start],
    elapsed = 0,
    steps = 0,
    warning = "";
  while (elapsed < time - 1e-12 && steps < 1000) {
    const j = serialKinematics("planar2", q).jacobian.slice(0, 2),
      solve = differentialIK(j, desired.slice(0, 2), method, damping);
    if (!solve.rates) {
      warning = solve.error;
      break;
    }
    const rate = Math.hypot(...solve.rates),
      dt = Math.min(0.01, time - elapsed, 0.025 / Math.max(rate, 1e-12));
    q = q.map((x, i) => x + solve.rates![i] * dt);
    elapsed += dt;
    steps++;
  }
  if (steps >= 1000 && elapsed < time - 1e-12)
    warning =
      "Integration limit reached near a difficult configuration; requested time was not fully advanced.";
  return { q, elapsed, warning };
}
