/** Two uniform rigid rods in the vertical XY plane, +Z joints, gravity -Y.
 * q1 measured from +X, q2 relative to link 1. SI units; no friction/contact.
 * Ideal joint torque is positive about +Z. I_i is about each rod's COM. */
export type Pair = [number, number];
export type ArmDynamics = {
  m1: number;
  m2: number;
  l1: number;
  l2: number;
  g: number;
};
export const initialArmDynamics = (): ArmDynamics => ({
  m1: 1,
  m2: 1,
  l1: 1.2,
  l2: 0.8,
  g: 9.81,
});
function check(p: ArmDynamics, ...states: Pair[]) {
  if (
    ![p.m1, p.m2, p.l1, p.l2, p.g, ...states.flat()].every(Number.isFinite) ||
    Math.min(p.m1, p.m2, p.l1, p.l2) <= 0 ||
    p.g < 0 ||
    states.some((s) => s.length !== 2)
  )
    throw new RangeError(
      "Use two finite coordinates/rates and positive masses/lengths",
    );
}
export function massMatrix(p: ArmDynamics, q: Pair) {
  check(p, q);
  const c1 = p.l1 / 2,
    c2 = p.l2 / 2,
    i1 = (p.m1 * p.l1 ** 2) / 12,
    i2 = (p.m2 * p.l2 ** 2) / 12,
    coupling = p.m2 * p.l1 * c2 * Math.cos(q[1]),
    b = i2 + p.m2 * c2 ** 2;
  return [
    [i1 + p.m1 * c1 ** 2 + p.m2 * p.l1 ** 2 + b + 2 * coupling, b + coupling],
    [b + coupling, b],
  ];
}
export function lagrangeDynamics(p: ArmDynamics, q: Pair, qd: Pair, qdd: Pair) {
  check(p, q, qd, qdd);
  const m = massMatrix(p, q),
    c1 = p.l1 / 2,
    c2 = p.l2 / 2,
    h = p.m2 * p.l1 * c2 * Math.sin(q[1]),
    velocity: Pair = [-h * (2 * qd[0] * qd[1] + qd[1] ** 2), h * qd[0] ** 2],
    gravity: Pair = [
      (p.m1 * c1 + p.m2 * p.l1) * p.g * Math.cos(q[0]) +
        p.m2 * c2 * p.g * Math.cos(q[0] + q[1]),
      p.m2 * c2 * p.g * Math.cos(q[0] + q[1]),
    ],
    inertial = m.map((row) => row[0] * qdd[0] + row[1] * qdd[1]) as Pair,
    torque = inertial.map((x, i) => x + velocity[i] + gravity[i]) as Pair,
    kinetic =
      0.5 *
      qd.reduce(
        (sum, x, i) => sum + x * (m[i][0] * qd[0] + m[i][1] * qd[1]),
        0,
      ),
    potential =
      (p.m1 * c1 + p.m2 * p.l1) * p.g * Math.sin(q[0]) +
      p.m2 * c2 * p.g * Math.sin(q[0] + q[1]);
  return { mass: m, inertial, velocity, gravity, torque, kinetic, potential };
}
const add = (a: Pair, b: Pair): Pair => [a[0] + b[0], a[1] + b[1]];
const scale = (a: Pair, k: number): Pair => [k * a[0], k * a[1]];
const cross = (a: Pair, b: Pair) => a[0] * b[1] - a[1] * b[0];
const angularAcceleration = (r: Pair, omega: number, alpha: number): Pair => [
  -alpha * r[1] - omega ** 2 * r[0],
  alpha * r[0] - omega ** 2 * r[1],
];
/** Independent world-frame planar recursive Newton–Euler. No mass-matrix use.
 * Forward: omega, alpha, origins/COM acceleration. Backward: transmitted forces
 * and moments. Exposes both passes for teaching and independent verification. */
export function recursiveNewtonEuler(
  p: ArmDynamics,
  q: Pair,
  qd: Pair,
  qdd: Pair,
) {
  check(p, q, qd, qdd);
  let angle = 0,
    omega = 0,
    alpha = 0,
    origin: Pair = [0, 0],
    originAcceleration: Pair = [0, 0];
  const links = q.map((x, i) => {
    angle += x;
    omega += qd[i];
    alpha += qdd[i];
    const length = i ? p.l2 : p.l1,
      mass = i ? p.m2 : p.m1,
      offset: Pair = [length * Math.cos(angle), length * Math.sin(angle)],
      comOffset = scale(offset, 0.5),
      com = add(origin, comOffset),
      acceleration = add(
        originAcceleration,
        angularAcceleration(comOffset, omega, alpha),
      ),
      force = scale(add(acceleration, [0, p.g]), mass),
      inertia = (mass * length ** 2) / 12,
      row = {
        origin,
        com,
        offset,
        comOffset,
        omega,
        alpha,
        acceleration,
        force,
        moment: inertia * alpha,
        transmittedForce: [0, 0] as Pair,
        transmittedMoment: 0,
      };
    origin = add(origin, offset);
    originAcceleration = add(
      originAcceleration,
      angularAcceleration(offset, omega, alpha),
    );
    return row;
  });
  let childForce: Pair = [0, 0],
    childMoment = 0;
  for (let i = links.length - 1; i >= 0; i--) {
    const row = links[i];
    row.transmittedMoment =
      row.moment +
      cross(row.comOffset, row.force) +
      childMoment +
      cross(row.offset, childForce);
    row.transmittedForce = add(row.force, childForce);
    childForce = row.transmittedForce;
    childMoment = row.transmittedMoment;
  }
  return { links, torque: links.map((r) => r.transmittedMoment) as Pair };
}
/** Inverse dynamics to forward dynamics via positive-definite 2x2 M solve. */
export function forwardDynamics(
  p: ArmDynamics,
  q: Pair,
  qd: Pair,
  torque: Pair,
): Pair {
  check(p, q, qd, torque);
  const d = lagrangeDynamics(p, q, qd, [0, 0]),
    m = d.mass,
    b = torque.map((x, i) => x - d.velocity[i] - d.gravity[i]),
    det = m[0][0] * m[1][1] - m[0][1] ** 2;
  if (!(det > 0)) throw new RangeError("Mass matrix must be positive definite");
  return [
    (m[1][1] * b[0] - m[0][1] * b[1]) / det,
    (-m[1][0] * b[0] + m[0][0] * b[1]) / det,
  ];
}
export type CoupledControl = {
  plant: ArmDynamics;
  model: ArmDynamics;
  kp: number;
  kd: number;
  torqueLimit: number;
  target: Pair;
  mode: "pd" | "gravity" | "computed";
  dt: number;
  seconds: number;
};
export const initialCoupledControl = (): CoupledControl => ({
  plant: initialArmDynamics(),
  model: initialArmDynamics(),
  kp: 25,
  kd: 10,
  torqueLimit: 30,
  target: [0.8, -0.5],
  mode: "computed",
  dt: 0.005,
  seconds: 4,
});
/** Zero-order-held sampled torque with RK4 plant; no integral term.
 * Computed torque uses model M and bias; saturation/parameter mismatch matter. */
export function coupledControl(s: CoupledControl) {
  check(s.plant, s.target);
  check(s.model);
  if (
    ![s.kp, s.kd, s.torqueLimit, s.dt, s.seconds].every(Number.isFinite) ||
    s.kp < 0 ||
    s.kd < 0 ||
    s.torqueLimit <= 0 ||
    s.dt < 0.001 ||
    s.dt > 0.02 ||
    s.seconds <= 0 ||
    s.seconds > 10
  )
    throw new RangeError("Invalid sampled control settings");
  let q: Pair = [0, 0],
    qd: Pair = [0, 0];
  const trace: {
    t: number;
    q: Pair;
    qd: Pair;
    torque: Pair;
    error: Pair;
    saturated: boolean;
  }[] = [];
  const steps = Math.ceil(s.seconds / s.dt),
    dt = s.seconds / steps;
  for (let n = 0; n <= steps; n++) {
    const error = s.target.map((x, i) => x - q[i]) as Pair,
      virtual = error.map((x, i) => s.kp * x - s.kd * qd[i]) as Pair,
      bias = lagrangeDynamics(s.model, q, qd, [0, 0]),
      command =
        s.mode === "computed"
          ? lagrangeDynamics(s.model, q, qd, virtual).torque
          : (virtual.map(
              (x, i) => x + (s.mode === "gravity" ? bias.gravity[i] : 0),
            ) as Pair),
      torque = command.map((x) =>
        Math.max(-s.torqueLimit, Math.min(s.torqueLimit, x)),
      ) as Pair;
    trace.push({
      t: n * dt,
      q: [...q],
      qd: [...qd],
      torque,
      error,
      saturated: command.some((x) => Math.abs(x) > s.torqueLimit),
    });
    if (n === steps) break;
    const derivative = (x: number[]) => [
        ...x.slice(2),
        ...forwardDynamics(
          s.plant,
          x.slice(0, 2) as Pair,
          x.slice(2) as Pair,
          torque,
        ),
      ],
      state = [...q, ...qd],
      k1 = derivative(state),
      k2 = derivative(state.map((x, i) => x + (dt * k1[i]) / 2)),
      k3 = derivative(state.map((x, i) => x + (dt * k2[i]) / 2)),
      k4 = derivative(state.map((x, i) => x + dt * k3[i])),
      next = state.map(
        (x, i) => x + (dt * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) / 6,
      );
    if (!next.every(Number.isFinite) || next.some((x) => Math.abs(x) > 1e6))
      throw new RangeError("Integration diverged; reduce gains or time step");
    q = next.slice(0, 2) as Pair;
    qd = next.slice(2) as Pair;
  }
  return trace;
}
