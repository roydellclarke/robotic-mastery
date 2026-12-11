/** Right handed XY plane, +Z revolute axes, metres and radians; column-vector transforms. */
export type RobotState = { q1: number; q2: number; l1: number; l2: number };
export const radians = (degrees: number) => (degrees * Math.PI) / 180;
export function fk({ q1, q2, l1, l2 }: RobotState) {
  const a = q1 + q2;
  const elbow: [number, number, number] = [
    l1 * Math.cos(q1),
    l1 * Math.sin(q1),
    0,
  ];
  const tip: [number, number, number] = [
    elbow[0] + l2 * Math.cos(a),
    elbow[1] + l2 * Math.sin(a),
    0,
  ];
  return {
    elbow,
    tip,
    orientation: a,
    matrix: [
      [Math.cos(a), -Math.sin(a), 0, tip[0]],
      [Math.sin(a), Math.cos(a), 0, tip[1]],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
  };
}
export function jacobian(s: RobotState) {
  const a = s.q1 + s.q2;
  return [
    [-s.l1 * Math.sin(s.q1) - s.l2 * Math.sin(a), -s.l2 * Math.sin(a)],
    [s.l1 * Math.cos(s.q1) + s.l2 * Math.cos(a), s.l2 * Math.cos(a)],
  ];
}
/** Both elbow solutions; unreachable points raise RangeError. Zero-length links unsupported. */
export function ik(x: number, y: number, l1: number, l2: number) {
  if (l1 <= 0 || l2 <= 0) throw new RangeError("Links must be positive");
  const c = (x * x + y * y - l1 * l1 - l2 * l2) / (2 * l1 * l2);
  if (Math.abs(c) > 1 + 1e-10) throw new RangeError("Target is unreachable");
  return [1, -1].map((sign) => {
    const q2 = sign * Math.acos(Math.max(-1, Math.min(1, c)));
    return {
      q1:
        Math.atan2(y, x) -
        Math.atan2(l2 * Math.sin(q2), l1 + l2 * Math.cos(q2)),
      q2,
      l1,
      l2,
    };
  });
}
export function rotationZ(a: number) {
  return [
    [Math.cos(a), -Math.sin(a), 0],
    [Math.sin(a), Math.cos(a), 0],
    [0, 0, 1],
  ];
}
/** Fixed-axis roll X, pitch Y, yaw Z: R = Rz(yaw) Ry(pitch) Rx(roll). */
export type FrameState = {
  roll: number;
  pitch: number;
  yaw: number;
  x: number;
  y: number;
  z: number;
};
export function framePose(s: FrameState) {
  const cr = Math.cos(s.roll),
    sr = Math.sin(s.roll),
    cp = Math.cos(s.pitch),
    sp = Math.sin(s.pitch),
    cy = Math.cos(s.yaw),
    sy = Math.sin(s.yaw);
  const matrix = [
    [cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr, s.x],
    [sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr, s.y],
    [-sp, cp * sr, cp * cr, s.z],
    [0, 0, 0, 1],
  ];
  return {
    tip: [s.x, s.y, s.z] as [number, number, number],
    orientation: s.yaw,
    matrix,
  };
}
