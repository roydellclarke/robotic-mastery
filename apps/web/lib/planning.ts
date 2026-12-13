/** Column-vector, right-handed rigid transforms. SI metres/radians/seconds. */
import { homogeneous } from "./advanced-spatial";
import { identity3 } from "./transforms";
import { axisRotation, multiplyRect } from "./rotations";
import { mechanisms, serialKinematics, type Mechanism } from "./engineering";
import { add3, sub3, scale3, mul3, cross3, norm3, type Vec3 } from "./spatial";
import { fk, ik, jacobian } from "./math";
import { timeScaling } from "./physical-models";
export type Matrix4 = number[][];
export const identity4 = () => homogeneous(identity3(), [0, 0, 0]);
export const position4 = (t: Matrix4): Vec3 => [t[0][3], t[1][3], t[2][3]];
export const rotation4 = (t: Matrix4) =>
  t.slice(0, 3).map((r) => r.slice(0, 3));
export type DHRow = {
  a: number;
  alpha: number;
  d: number;
  theta: number;
  kind: "R" | "P";
};
export type DHConvention = "standard" | "modified";
export const initialDH = (): DHRow[] => [
  { a: 0, alpha: Math.PI / 2, d: 0.6, theta: 0, kind: "R" },
  { a: 1.2, alpha: 0, d: 0, theta: 0, kind: "R" },
  { a: 0.8, alpha: 0, d: 0, theta: 0, kind: "R" },
];
/** Standard: Rz(theta)Tz(d)Tx(a)Rx(alpha).
 * Craig modified: Tx(a_prev)Rx(alpha_prev)Rz(theta)Tz(d).
 * The same numbers describe different frames/mechanisms when order changes.
 * q adds to theta for R, d for P. Returns all elementary cumulative stages. */
export function dhChain(rows: DHRow[], q: number[], convention: DHConvention) {
  if (
    !rows.length ||
    rows.length !== q.length ||
    rows.some(
      (r, i) =>
        ![r.a, r.alpha, r.d, r.theta, q[i]].every(Number.isFinite) ||
        !["R", "P"].includes(r.kind),
    )
  )
    throw new RangeError("DH rows and finite joint coordinates must match.");
  let matrix = identity4();
  const stages = [{ matrix, label: "Base" }],
    frames = [matrix];
  rows.forEach((r, i) => {
    const theta = r.theta + (r.kind === "R" ? q[i] : 0),
      d = r.d + (r.kind === "P" ? q[i] : 0);
    const rz = {
        matrix: homogeneous(axisRotation("Z", theta), [0, 0, 0]),
        label: `Row ${i + 1} Rz`,
      },
      tz = {
        matrix: homogeneous(identity3(), [0, 0, d]),
        label: `Row ${i + 1} Tz`,
      },
      tx = {
        matrix: homogeneous(identity3(), [r.a, 0, 0]),
        label: `Row ${i + 1} Tx`,
      },
      rx = {
        matrix: homogeneous(axisRotation("X", r.alpha), [0, 0, 0]),
        label: `Row ${i + 1} Rx`,
      };
    (convention === "standard" ? [rz, tz, tx, rx] : [tx, rx, rz, tz]).forEach(
      (step) => {
        matrix = multiplyRect(matrix, step.matrix);
        stages.push({ matrix, label: step.label });
      },
    );
    frames.push(matrix);
  });
  return { matrix, frames, stages, tip: position4(matrix) };
}
/** Space POE from home axes, using rotations about an axis line rather than DH.
 * Revolute exponential p=(I-R)o; prismatic exponential p=q axis.
 * No helical joints. M is the zero-coordinate tool transform. */
export function productOfExponentials(model: Mechanism, q: number[]) {
  const defs = mechanisms[model].joints;
  if (q.length !== defs.length || !q.every(Number.isFinite))
    throw new RangeError("Invalid joint coordinates");
  const home = serialKinematics(
    model,
    q.map(() => 0),
  );
  let product = identity4();
  const screws = home.joints.map((j) => ({
    omega: j.kind === "R" ? j.axis : ([0, 0, 0] as Vec3),
    v: j.kind === "R" ? scale3(cross3(j.axis, j.origin), -1) : j.axis,
  }));
  const factors = home.joints.map((j, i) => {
    // Home axes of these declared chains align with cardinal axes.
    const r = j.kind === "R" ? axisRotation(defs[i].axis, q[i]) : identity3();
    const p =
      j.kind === "R" ? sub3(j.origin, mul3(r, j.origin)) : scale3(j.axis, q[i]);
    const factor = homogeneous(r, p);
    product = multiplyRect(product, factor);
    return factor;
  });
  const homeMatrix = homogeneous(home.rotation, home.tip);
  return {
    matrix: multiplyRect(product, homeMatrix),
    home: homeMatrix,
    screws,
    factors,
  };
}
export type WorkspaceSettings = {
  l1: number;
  l2: number;
  tool: number;
  x: number;
  y: number;
  phi: number;
};
export const initialWorkspace = (): WorkspaceSettings => ({
  l1: 1.2,
  l2: 0.8,
  tool: 0.3,
  x: 1,
  y: 0.6,
  phi: 0,
});
/** Exact planar 3R task test with all joints free to turn, no collision/limits.
 * Dexterous means every in-plane orientation, not all 3D orientations. */
export function workspace(s: WorkspaceSettings) {
  if (
    !Object.values(s).every(Number.isFinite) ||
    s.l1 <= 0 ||
    s.l2 <= 0 ||
    s.tool < 0
  )
    throw new RangeError("Finite task and positive arm lengths required");
  const wrist: Vec3 = [
      s.x - s.tool * Math.cos(s.phi),
      s.y - s.tool * Math.sin(s.phi),
      0,
    ],
    inner = Math.abs(s.l1 - s.l2),
    outer = s.l1 + s.l2,
    rho = Math.hypot(s.x, s.y),
    r = norm3(wrist),
    reachable =
      rho + s.tool >= inner - 1e-10 && Math.abs(rho - s.tool) <= outer + 1e-10,
    oriented = r >= inner - 1e-10 && r <= outer + 1e-10,
    dexterous =
      Math.abs(rho - s.tool) >= inner - 1e-10 && rho + s.tool <= outer + 1e-10;
  const branches = oriented
    ? ik(wrist[0], wrist[1], s.l1, s.l2).map((b) => [
        b.q1,
        b.q2,
        s.phi - b.q1 - b.q2,
      ])
    : [];
  return {
    wrist,
    inner,
    outer,
    rho,
    r,
    reachable,
    oriented,
    dexterous,
    branches,
  };
}
export type PlanSettings = {
  l1: number;
  l2: number;
  start: [number, number];
  end: [number, number];
  duration: number;
  order: "cubic" | "quintic";
  space: "joint" | "cartesian";
  rateLimit: number;
  accelerationLimit: number;
  jointLimit: number;
  obstacle: { x: number; y: number; radius: number; enabled: boolean };
};
export const initialPlan = (): PlanSettings => ({
  l1: 1.2,
  l2: 0.8,
  start: [0, 0.7],
  end: [Math.PI / 2, 0.7],
  duration: 3,
  order: "quintic",
  space: "joint",
  rateLimit: 2,
  accelerationLimit: 5,
  jointLimit: Math.PI * 2,
  obstacle: { x: 0.7, y: 0.7, radius: 0.18, enabled: false },
});
function solve2(j: number[][], v: number[]) {
  const d = j[0][0] * j[1][1] - j[0][1] * j[1][0];
  if (Math.abs(d) < 1e-9) return null;
  return [
    (j[1][1] * v[0] - j[0][1] * v[1]) / d,
    (-j[1][0] * v[0] + j[0][0] * v[1]) / d,
  ];
}
const unwrap = (q: number, near: number) =>
  near + Math.atan2(Math.sin(q - near), Math.cos(q - near));
/** Snapshot of a 2R motion; Cartesian interpolation uses the starting elbow branch.
 * q derivatives are analytical via J and Jdot, never a finite sample estimate. */
export function planSample(s: PlanSettings, u: number) {
  if (
    ![
      s.l1,
      s.l2,
      s.duration,
      s.rateLimit,
      s.accelerationLimit,
      s.jointLimit,
      ...s.start,
      ...s.end,
      u,
      s.obstacle.x,
      s.obstacle.y,
      s.obstacle.radius,
    ].every(Number.isFinite) ||
    Math.min(
      s.l1,
      s.l2,
      s.duration,
      s.rateLimit,
      s.accelerationLimit,
      s.jointLimit,
    ) <= 0 ||
    s.obstacle.radius < 0
  )
    throw new RangeError("Invalid trajectory settings");
  const scale = timeScaling(u, s.duration, s.order),
    pose = (q: number[]) => ({ q1: q[0], q2: q[1], l1: s.l1, l2: s.l2 }),
    a = fk(pose(s.start)).tip,
    b = fk(pose(s.end)).tip,
    delta = sub3(b, a);
  let q = s.start.map((x, i) => x + (s.end[i] - x) * scale.s),
    qd = q.map((_, i) => (s.end[i] - s.start[i]) * scale.sd),
    qdd = q.map((_, i) => (s.end[i] - s.start[i]) * scale.sdd);
  const desired = add3(a, scale3(delta, scale.s));
  if (s.space === "cartesian") {
    let choices;
    try {
      choices = ik(desired[0], desired[1], s.l1, s.l2);
    } catch {
      return {
        valid: false as const,
        issue: "Unreachable Cartesian waypoint",
        desired,
        u,
      };
    }
    const c = choices[Math.sin(s.start[1]) >= 0 ? 0 : 1];
    // A valid straight segment sweeps less than pi in polar angle. Follow that
    // continuous angle from the actual seed, rather than an unrelated linear
    // interpolation of joint endpoint labels across the +/-pi branch cut.
    const polar = Math.atan2(desired[1], desired[0]),
      polarStart = Math.atan2(a[1], a[0]),
      polarChange = Math.atan2(
        Math.sin(polar - polarStart),
        Math.cos(polar - polarStart),
      ),
      offset = (elbow: number) =>
        Math.atan2(s.l2 * Math.sin(elbow), s.l1 + s.l2 * Math.cos(elbow));
    q = [
      s.start[0] + polarChange + offset(s.start[1]) - offset(c.q2),
      unwrap(c.q2, s.start[1]),
    ];
    const j = jacobian(pose(q)),
      rate = solve2(j, scale3(delta, scale.sd));
    if (!rate)
      return {
        valid: false as const,
        issue: "Singular Cartesian rate map",
        desired,
        u,
      };
    qd = rate;
    const t = q[0] + q[1],
      td = qd[0] + qd[1],
      convective = [
        -s.l1 * Math.cos(q[0]) * qd[0] ** 2 - s.l2 * Math.cos(t) * td ** 2,
        -s.l1 * Math.sin(q[0]) * qd[0] ** 2 - s.l2 * Math.sin(t) * td ** 2,
      ];
    qdd = solve2(j, [
      delta[0] * scale.sdd - convective[0],
      delta[1] * scale.sdd - convective[1],
    ])!;
  }
  const m = fk(pose(q)),
    j = jacobian(pose(q)),
    velocity = j.map((row) => row.reduce((sum, x, i) => sum + x * qd[i], 0)),
    pointDistance = (p: Vec3, r: Vec3) => {
      const d = sub3(r, p),
        w = sub3([s.obstacle.x, s.obstacle.y, 0], p),
        k = Math.max(
          0,
          Math.min(
            1,
            (w[0] * d[0] + w[1] * d[1]) /
              Math.max(1e-20, d[0] ** 2 + d[1] ** 2),
          ),
        );
      return Math.hypot(w[0] - k * d[0], w[1] - k * d[1]);
    },
    collision =
      s.obstacle.enabled &&
      Math.min(
        pointDistance([0, 0, 0], m.elbow),
        pointDistance(m.elbow, m.tip),
      ) <= s.obstacle.radius;
  const issues = [
    ...(q.some((x) => Math.abs(x) > s.jointLimit + 1e-9)
      ? ["Joint position limit"]
      : []),
    ...(qd.some((x) => Math.abs(x) > s.rateLimit + 1e-9)
      ? ["Joint rate limit"]
      : []),
    ...(qdd.some((x) => Math.abs(x) > s.accelerationLimit + 1e-9)
      ? ["Joint acceleration limit"]
      : []),
    ...(collision ? ["Link intersects disk obstacle"] : []),
  ];
  return {
    valid: true as const,
    q,
    qd,
    qdd,
    tip: m.tip,
    elbow: m.elbow,
    velocity,
    desired,
    collision,
    issues,
    u,
  };
}
/** Sampled validation only: no continuous-time collision guarantee. */
export function validatePlan(s: PlanSettings, count = 200) {
  if (!Number.isInteger(count) || count < 2 || count > 2000)
    throw new RangeError("Use 2–2000 sample intervals");
  const samples = Array.from({ length: count + 1 }, (_, i) =>
    planSample(s, i / count),
  );
  const failures = samples.flatMap((r) =>
    r.valid
      ? r.issues.map((issue) => ({ u: r.u, issue }))
      : [{ u: r.u, issue: r.issue }],
  );
  return {
    samples,
    failures,
    passed: failures.length === 0,
    peakRate: Math.max(
      0,
      ...samples.flatMap((r) => (r.valid ? r.qd.map(Math.abs) : [])),
    ),
    peakAcceleration: Math.max(
      0,
      ...samples.flatMap((r) => (r.valid ? r.qdd.map(Math.abs) : [])),
    ),
  };
}
