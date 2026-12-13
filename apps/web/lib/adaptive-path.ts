import { lessons } from "./curriculum";
import { conceptPrerequisites } from "./concept-dependencies";
import { conceptEvidence, type EvidenceSources } from "./knowledge";
import { engineeringReview } from "./engineering-evidence";
import { engineeringIds } from "./engineering";
import { engineeringLessons } from "./engineering-lessons";
import { retrievalIds, retrievalSchedule } from "./spatial-retrieval";
import { evidence, type Skill } from "./mastery";
import { checkPractice } from "./course";
export function recordedPracticeLessons(get: (key: string) => string | null) {
  return lessons
    .filter((l) => {
      try {
        const p = JSON.parse(get(`academy-lesson-v1-${l.id}`) || "null");
        return (
          p &&
          Number.isInteger(p.attempts) &&
          p.attempts > 0 &&
          typeof p.response === "string" &&
          checkPractice(l.id, p.response) === true
        );
      } catch {
        return false;
      }
    })
    .map((l) => l.id);
}
export type LearningStep = {
  kind: "repair" | "due" | "prerequisite" | "target";
  title: string;
  reason: string;
  href: string;
};
/** Recommendations describe observed formative evidence, never prerequisite mastery. */
export function learningSteps(
  target: number,
  s: EvidenceSources,
  now: number,
  practice: number[] = [],
): LearningStep[] {
  if (
    !Number.isInteger(target) ||
    target < 1 ||
    target > 50 ||
    !Number.isFinite(now) ||
    now < 0
  )
    throw new RangeError("Valid target and real timestamp required");
  const result: LearningStep[] = [];
  const observed = {
    ...s.engineering,
    attempts: s.engineering.attempts.filter((a) => a.at <= now),
  };
  for (const lab of engineeringIds) {
    const failed = engineeringReview(observed, lab).filter(
      (r) => r.needsReview,
    );
    if (failed.length)
      result.push({
        kind: "repair",
        title: `Reconstruct ${engineeringLessons[lab].title}`,
        reason: `Latest current-edition ${failed.map((r) => r.dimension).join(", ")} check needs work. ${engineeringLessons[lab].repair}`,
        href: `/?view=engineering&lab=${lab}`,
      });
    if (result.length === 2) break;
  }
  let dueCount = 0;
  for (const lab of retrievalIds) {
    const review = retrievalSchedule(s.retrieval, lab, now);
    if (review.ready && dueCount < 2) {
      result.push({
        kind: "due",
        title: `Delayed numerical recall: ${lab}`,
        reason: `A baseline exists and its review is due. Early practice does not count as delayed recall or postpone this review.`,
        href: `/?view=spatial&lab=retrieval&concept=${lab}`,
      });
      dueCount++;
    }
  }
  for (const review of s.workshop.reviews) {
    if (dueCount >= 2) break;
    if (
      evidence(s.workshop, review.skill).transfer &&
      review.due > 0 &&
      review.due <= now
    ) {
      result.push({
        kind: "due",
        title: `Workshop retrieval: ${review.skill}`,
        reason:
          "Your independent-transfer baseline has a due review. Complete the retrieval task, not only the reading.",
        href: `/?view=mastery&skill=${review.skill}`,
      });
      dueCount++;
    }
  }
  const prerequisites: number[] = [],
    visited = new Set<number>();
  function walk(id: number) {
    if (visited.has(id)) return;
    visited.add(id);
    for (const p of conceptPrerequisites[id] || []) {
      walk(p);
      if (!prerequisites.includes(p)) prerequisites.push(p);
    }
  }
  walk(target);
  const workshop: Record<number, Skill> = {
    19: "fk",
    21: "ik",
    24: "jacobian",
    27: "singularity",
  };
  let missing = 0;
  for (const id of prerequisites) {
    const e = conceptEvidence(id, s, now),
      hasCase =
        practice.includes(id) ||
        e.spatialChecks > 0 ||
        e.code > 0 ||
        e.capstone > 0 ||
        e.dimensions.some((d) => d.verified > 0) ||
        (workshop[id] && evidence(s.workshop, workshop[id]).transfer);
    if (!hasCase && missing < 2) {
      result.push({
        kind: "prerequisite",
        title: `Check prerequisite: ${lessons[id - 1].title}`,
        reason:
          "No mapped formative case is recorded for this prerequisite. That means not assessed, not failed. Study it and independently check a case before relying on it downstream.",
        href: `/?lesson=${id}`,
      });
      missing++;
    }
  }
  result.push({
    kind: "target",
    title: `Explore: ${lessons[target - 1].title}`,
    reason:
      "You may explore the selected topic now. Access to reading or a laboratory does not clear prerequisites, grant mastery or replace independent review.",
    href: `/?lesson=${target}`,
  });
  return result;
}
