export const poseEvidenceKey = "academy-pose-ik-v1";
export function poseCase(seed: number) {
  const degrees = 30 + (seed % 6) * 20,
    current = (seed % 3) * 10,
    length = 0.2 + (seed % 5) * 0.1,
    position = 0.05 + (seed % 4) * 0.05,
    angle = ((degrees - current) * Math.PI) / 180,
    cost = Math.hypot(position, length * angle);
  return {
    prompt: `Current and target frames share world +Z rotation axis. Current yaw=${current} degrees, target yaw=${degrees} degrees; position error=[${position.toFixed(2)},0,0] m and orientation scale ell=${length.toFixed(1)} m/rad. Find the remaining orientation-error magnitude (rad), then the weighted six-component error norm (m-equivalent).`,
    angle,
    cost,
  };
}
export type PoseAttempt = {
  seed: number;
  at: number;
  angle: number;
  cost: number;
  passed: boolean;
};
export type PoseBook = {
  version: 1;
  attempts: PoseAttempt[];
  notes: string;
  draft: string;
};
export const emptyPoseBook = (): PoseBook => ({
  version: 1,
  attempts: [],
  notes: "",
  draft: "",
});
export function loadPoseBook(raw: string | null): PoseBook {
  const b = emptyPoseBook();
  try {
    const v = JSON.parse(raw || "null");
    if (v?.version !== 1) return b;
    for (const key of ["notes", "draft"] as const)
      if (typeof v[key] === "string") b[key] = v[key].slice(0, 16000);
    if (Array.isArray(v.attempts))
      b.attempts = v.attempts.filter((a: PoseAttempt) => {
        if (
          !a ||
          !Number.isSafeInteger(a.seed) ||
          a.seed < 0 ||
          ![a.at, a.angle, a.cost].every(Number.isFinite) ||
          a.at < 0
        )
          return false;
        const c = poseCase(a.seed);
        return (
          a.passed ===
          (Math.abs(a.angle - c.angle) < 0.005 &&
            Math.abs(a.cost - c.cost) < 0.005)
        );
      });
  } catch {}
  return b;
}
