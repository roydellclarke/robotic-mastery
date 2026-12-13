import { lagrangeDynamics, initialArmDynamics } from "./coupled-dynamics";
export const dynamicsKey = "academy-coupled-dynamics-v1";
export type DynamicsAttempt = {
  at: number;
  seed: number;
  answer: number;
  expected: number;
  passed: boolean;
};
export type DynamicsBook = {
  version: 1;
  attempts: DynamicsAttempt[];
  notes: string;
  draft: string;
};
export const emptyDynamics = (): DynamicsBook => ({
  version: 1,
  attempts: [],
  notes: "",
  draft: "",
});
export function dynamicsCase(seed: number) {
  const m2 = 0.5 + (seed % 8) * 0.25,
    p = { ...initialArmDynamics(), m2 },
    q2 = seed % 2 ? Math.PI / 2 : 0;
  return {
    prompt: `Two uniform rods have m1=1 kg, m2=${m2} kg, L1=1.2 m, L2=0.8 m. At q1=0, q2=${seed % 2 ? 90 : 0} degrees, all rates/accelerations zero, gravity -Y with g=9.81 m/s²: find shoulder holding torque (N·m).`,
    expected: lagrangeDynamics(p, [0, q2], [0, 0], [0, 0]).torque[0],
    reason: `Shoulder supports both link weights: (1*0.6+${m2}*1.2)*9.81 + ${m2}*0.4*9.81*cos(${seed % 2 ? "pi/2" : "0"}). The final term ${seed % 2 ? "vanishes because the second COM is vertically above the elbow" : "adds a clockwise gravity moment requiring positive holding torque"}.`,
  };
}
export function loadDynamics(raw: string | null): DynamicsBook {
  const b = emptyDynamics();
  try {
    const v = JSON.parse(raw || "null");
    if (v?.version !== 1) return b;
    for (const key of ["notes", "draft"] as const)
      if (typeof v[key] === "string") b[key] = v[key].slice(0, 16000);
    if (Array.isArray(v.attempts))
      b.attempts = v.attempts.filter((a: DynamicsAttempt) => {
        if (
          !a ||
          !Number.isSafeInteger(a.seed) ||
          a.seed < 0 ||
          !Number.isFinite(a.at) ||
          a.at < 0 ||
          !Number.isFinite(a.answer) ||
          !Number.isFinite(a.expected)
        )
          return false;
        const expected = dynamicsCase(a.seed).expected;
        return (
          Math.abs(expected - a.expected) < 1e-9 &&
          a.passed === Math.abs(a.answer - expected) < 0.005
        );
      });
  } catch {}
  return b;
}
