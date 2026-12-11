import {
  spatialIds,
  spatialInitial,
  evaluateSpatial,
  type SpatialLab,
} from "./spatial";
import {
  transformIds,
  transformChallenge,
  type TransformLab,
} from "./transforms";
import {
  advancedIds,
  advancedChallenge,
  type AdvancedLab,
} from "./advanced-spatial";
export const retrievalIds = [
  ...spatialIds,
  ...transformIds,
  ...advancedIds,
] as const;
export type RetrievalLab = (typeof retrievalIds)[number];
export const retrievalKey = "academy-spatial-retrieval-v1";
export const DAY = 86400000;
export type RetrievalAttempt = {
  lab: RetrievalLab;
  at: number;
  seed: number;
  answer: number;
  expected: number;
  passed: boolean;
};
export type RetrievalBook = { version: 1; attempts: RetrievalAttempt[] };
export const emptyRetrieval = (): RetrievalBook => ({
  version: 1,
  attempts: [],
});
export function retrievalCase(lab: RetrievalLab, seed: number) {
  if (transformIds.includes(lab as TransformLab))
    return transformChallenge(lab as TransformLab, seed);
  if (advancedIds.includes(lab as AdvancedLab))
    return advancedChallenge(lab as AdvancedLab, seed);
  const s = spatialInitial(),
    k = 1 + (seed % 9) * 0.25;
  s.yaw = Math.PI / 2;
  s.translation = [k, 0, 0];
  s.point = [k, 2, 0];
  let prompt = "",
    expected = 0;
  if (lab === "coordinates") {
    prompt = `A frame has world origin [${k},0,0] m and +90° Z yaw. The world point is [${k},2,0] m. What is its local X coordinate (m)?`;
    expected = evaluateSpatial(lab as SpatialLab, s).local[0];
  } else if (lab === "frame-change") {
    s.translation = [0, k, 0];
    s.point = [2, 0, 0];
    prompt = `A fixed world point is [2,0,0] m. A frame has origin [0,${k},0] m and +90° Z yaw. What is the point's local X coordinate (m)?`;
    expected = evaluateSpatial(lab as SpatialLab, s).local[0];
  } else if (lab === "handedness") {
    s.reflect = seed % 2 === 0;
    s.reverse = seed % 3 === 0;
    prompt = `Start from a right-handed basis rotated +90° about Z. ${s.reflect ? "Negate its X basis vector." : "Keep all basis vectors unchanged."} Compute the world Z component of ${s.reverse ? "Y cross X" : "X cross Y"}.`;
    expected = evaluateSpatial(lab as SpatialLab, s).product[2];
  } else {
    s.translation = [0, 0, 0];
    s.point = [k, 0, 0];
    s.pivot = seed % 2 ? "centre" : "world";
    prompt = `A body's centre starts at [${k},0,0] m. Rotate it +90° about Z using the ${s.pivot === "world" ? "world origin" : "body centre"} as pivot. What is the centre's world Y coordinate (m)?`;
    expected = evaluateSpatial(lab as SpatialLab, s).centre[1];
  }
  return { prompt, expected, state: s };
}
export function loadRetrieval(raw: string | null): RetrievalBook {
  const out = emptyRetrieval();
  try {
    const b = JSON.parse(raw || "null");
    if (b?.version !== 1 || !Array.isArray(b.attempts)) return out;
    out.attempts = b.attempts.filter((a: RetrievalAttempt) => {
      if (
        !a ||
        !retrievalIds.includes(a.lab) ||
        !Number.isFinite(a.at) ||
        a.at < 0 ||
        !Number.isSafeInteger(a.seed) ||
        a.seed < 0 ||
        !Number.isFinite(a.answer) ||
        !Number.isFinite(a.expected) ||
        typeof a.passed !== "boolean"
      )
        return false;
      const expected = retrievalCase(a.lab, a.seed).expected;
      return (
        Math.abs(expected - a.expected) < 1e-9 &&
        a.passed === Math.abs(a.answer - expected) < 0.005
      );
    });
  } catch {}
  return out;
}
// Scheduling is derived from validated evidence, never from a slider, reading or clock preview.
export function retrievalSchedule(
  book: RetrievalBook,
  lab: RetrievalLab,
  now: number,
) {
  let baseline: number | null = null,
    due: number | null = null,
    streak = 0,
    delayedPasses = 0;
  const intervals = [1, 3, 7, 14, 30];
  for (const a of book.attempts
    .filter((a) => a.lab === lab && a.at <= now)
    .sort((a, b) => a.at - b.at)) {
    if (baseline === null) {
      if (a.passed) {
        baseline = a.at;
        due = a.at + DAY;
      }
    } else if (due !== null && a.at >= due) {
      if (a.passed) {
        delayedPasses++;
        streak++;
      } else streak = 0;
      due = a.at + intervals[Math.min(streak, intervals.length - 1)] * DAY;
    }
  }
  return {
    baseline,
    due,
    streak,
    delayedPasses,
    ready: due !== null && now >= due,
  };
}
export function recordRetrieval(
  book: RetrievalBook,
  lab: RetrievalLab,
  seed: number,
  answer: number,
  now: number,
) {
  if (
    !Number.isFinite(answer) ||
    !Number.isFinite(now) ||
    now < 0 ||
    !Number.isSafeInteger(seed) ||
    seed < 0
  )
    throw new RangeError("A finite answer, time and valid case are required.");
  const expected = retrievalCase(lab, seed).expected;
  const attempt: RetrievalAttempt = {
    lab,
    seed,
    answer,
    expected,
    passed: Math.abs(answer - expected) < 0.005,
    at: now,
  };
  return { book: { ...book, attempts: [...book.attempts, attempt] }, attempt };
}
