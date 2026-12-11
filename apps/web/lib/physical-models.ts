export function timeScaling(
  u: number,
  duration: number,
  order: "linear" | "cubic" | "quintic",
) {
  if (!Number.isFinite(u) || !Number.isFinite(duration) || duration <= 0)
    throw new RangeError("Positive duration and finite time required.");
  u = Math.max(0, Math.min(1, u));
  if (order === "linear") return { s: u, sd: 1 / duration, sdd: 0 };
  if (order === "cubic")
    return {
      s: 3 * u * u - 2 * u * u * u,
      sd: (6 * u - 6 * u * u) / duration,
      sdd: (6 - 12 * u) / (duration * duration),
    };
  return {
    s: 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5,
    sd: (30 * u * u - 60 * u ** 3 + 30 * u ** 4) / duration,
    sdd: (60 * u - 180 * u * u + 120 * u ** 3) / (duration * duration),
  };
}
export function rodDynamics(
  mass: number,
  length: number,
  q: number,
  qd: number,
  qdd: number,
  torque: number,
  g = 9.81,
) {
  if (
    mass <= 0 ||
    length <= 0 ||
    ![mass, length, q, qd, qdd, torque, g].every(Number.isFinite)
  )
    throw new RangeError("Finite state and positive mass and length required.");
  const centre = length / 2,
    inertia = (mass * length * length) / 3,
    gravity = mass * g * centre * Math.cos(q);
  return {
    centre,
    inertia,
    gravity,
    kinetic: 0.5 * inertia * qd * qd,
    potential: mass * g * centre * Math.sin(q),
    required: inertia * qdd + gravity,
    acceleration: (torque - gravity) / inertia,
  };
}
export type ControlSettings = {
  kp: number;
  ki: number;
  kd: number;
  mass: number;
  length: number;
  target: number;
  limit: number;
  feedback: boolean;
  compensation: boolean;
  gravity: boolean;
  quantization: number;
  delay: number;
};
export const initialControl: ControlSettings = {
  kp: 8,
  ki: 0,
  kd: 3,
  mass: 1,
  length: 1,
  target: 1,
  limit: 12,
  feedback: true,
  compensation: false,
  gravity: false,
  quantization: 0,
  delay: 0,
};
/** Deterministic ideal one-link simulation. RK4 plant; sampled controller and conditional integral anti-windup. */
export function controlTrace(s: ControlSettings) {
  if (
    !Object.values(s).every(
      (v) => typeof v === "boolean" || Number.isFinite(v),
    ) ||
    s.mass <= 0 ||
    s.length <= 0 ||
    s.limit <= 0 ||
    s.delay < 0 ||
    s.delay > 0.5 ||
    s.quantization < 0
  )
    throw new RangeError("Invalid control settings.");
  const dt = 0.005,
    g = s.gravity ? 9.81 : 0,
    inertia = (s.mass * s.length * s.length) / 3,
    gravity = (q: number) => ((s.mass * g * s.length) / 2) * Math.cos(q),
    b = 0.15;
  let q = 0,
    qd = 0,
    integral = 0;
  const rows: {
    t: number;
    q: number;
    qd: number;
    error: number;
    measured: number;
    command: number;
    torque: number;
    saturated: boolean;
  }[] = [];
  for (let i = 0; i <= 800; i++) {
    const delayed =
        rows[Math.max(0, rows.length - 1 - Math.round(s.delay / dt))],
      past = delayed ? delayed.q : q,
      measured =
        s.quantization > 0
          ? Math.round(past / s.quantization) * s.quantization
          : past,
      error = s.target - measured;
    let command = s.feedback
      ? s.kp * error + s.ki * integral - s.kd * (delayed?.qd ?? qd)
      : s.kp * s.target;
    if (s.compensation) command += gravity(measured);
    const torque = Math.max(-s.limit, Math.min(s.limit, command)),
      saturated = Math.abs(command) > s.limit;
    rows.push({
      t: i * dt,
      q,
      qd,
      error,
      measured,
      command,
      torque,
      saturated,
    });
    if (!saturated || Math.sign(error) !== Math.sign(command))
      integral += error * dt;
    const acceleration = (x: number, v: number) =>
      (torque - b * v - gravity(x)) / inertia;
    const a1 = acceleration(q, qd),
      v1 = qd,
      a2 = acceleration(q + (dt * v1) / 2, qd + (dt * a1) / 2),
      v2 = qd + (dt * a1) / 2,
      a3 = acceleration(q + (dt * v2) / 2, qd + (dt * a2) / 2),
      v3 = qd + (dt * a2) / 2,
      a4 = acceleration(q + dt * v3, qd + dt * a3),
      v4 = qd + dt * a3;
    q += (dt * (v1 + 2 * v2 + 2 * v3 + v4)) / 6;
    qd += (dt * (a1 + 2 * a2 + 2 * a3 + a4)) / 6;
  }
  return rows;
}
