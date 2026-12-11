/** XY plane, +Z revolute axis; SI units and radians internally. */
export function singleLink(length: number, q: number, qdot: number) {
  const x = length * Math.cos(q),
    y = length * Math.sin(q);
  const jx = -length * Math.sin(q),
    jy = length * Math.cos(q);
  return {
    x,
    y,
    jx,
    jy,
    vx: jx * qdot,
    vy: jy * qdot,
    speed: length * Math.abs(qdot),
  };
}
export function rightAngleDifference(length: number, stepDegrees: number) {
  const h = (stepDegrees * Math.PI) / 180,
    q = Math.PI / 2;
  const before = singleLink(length, q - h, 0).x,
    at = singleLink(length, q, 0).x,
    after = singleLink(length, q + h, 0).x;
  return { h, before, at, after, delta: after - at, slope: (after - at) / h };
}
