import { fk, jacobian } from "./math";
import { differentialIK } from "./engineering";
export const capstoneKey = "academy-jacobian-capstone-v1";
export const capstoneFields = [
  ["Tool X", "m"],
  ["Tool Y", "m"],
  ["J11", "m/rad"],
  ["J12", "m/rad"],
  ["J21", "m/rad"],
  ["J22", "m/rad"],
  ["Tool velocity X", "m/s"],
  ["Tool velocity Y", "m/s"],
  ["det J", "m²/rad²"],
  ["Inverse shoulder rate", "rad/s"],
  ["Inverse elbow rate", "rad/s"],
] as const;
export function capstoneCase(seed: number) {
  const state = {
      q1: seed % 3 === 2 ? Math.PI / 4 : 0,
      q2: seed % 2 ? -Math.PI / 2 : Math.PI / 2,
      l1: 1.2 + 0.2 * (seed % 4),
      l2: 0.8 + 0.1 * (seed % 3),
    },
    rates = [0.5, -0.25],
    p = fk(state).tip,
    j = jacobian(state),
    velocity = j.map((row) => row.reduce((s, x, i) => s + x * rates[i], 0)),
    inverse = differentialIK(j, velocity, "inverse", 0).rates!;
  return {
    state,
    rates,
    desired: velocity,
    expected: [
      p[0],
      p[1],
      ...j.flat(),
      ...velocity,
      j[0][0] * j[1][1] - j[0][1] * j[1][0],
      ...inverse,
    ],
  };
}
export type CapstoneAttempt = {
  at: number;
  seed: number;
  answers: number[];
  passed: boolean;
};
export type CapstoneBook = { version: 1; attempts: CapstoneAttempt[] };
export const emptyCapstone = (): CapstoneBook => ({ version: 1, attempts: [] });
export function gradeCapstone(seed: number, answers: number[]) {
  const expected = capstoneCase(seed).expected;
  return expected.map(
    (x, i) => Number.isFinite(answers[i]) && Math.abs(answers[i] - x) < 0.005,
  );
}
export function loadCapstone(raw: string | null): CapstoneBook {
  const b = emptyCapstone();
  try {
    const v = JSON.parse(raw || "null");
    if (v?.version !== 1 || !Array.isArray(v.attempts)) return b;
    b.attempts = v.attempts.filter(
      (a: CapstoneAttempt) =>
        a &&
        Number.isFinite(a.at) &&
        a.at >= 0 &&
        Number.isSafeInteger(a.seed) &&
        a.seed >= 0 &&
        Array.isArray(a.answers) &&
        a.answers.length === 11 &&
        a.answers.every(Number.isFinite) &&
        typeof a.passed === "boolean" &&
        a.passed === gradeCapstone(a.seed, a.answers).every(Boolean),
    );
  } catch {}
  return b;
}
