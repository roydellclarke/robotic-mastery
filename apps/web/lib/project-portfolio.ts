/** Project drafts and explicitly reported review evidence; never automatic mastery. */
export const projectPortfolioKey = "academy-project-portfolio-v1";
export const projectDimensions = [
  "concept",
  "spatial",
  "derivation",
  "implementation",
  "diagnosis",
  "transfer",
] as const;
export type ProjectDimension = (typeof projectDimensions)[number];
export const projectWeights: Record<ProjectDimension, number> = {
  concept: 0.2,
  spatial: 0.15,
  derivation: 0.2,
  implementation: 0.2,
  diagnosis: 0.15,
  transfer: 0.1,
};
export const projectPrompts: Record<ProjectDimension, string> = {
  concept:
    "Explain the physical relationship and the limit of your analogy in your own words.",
  spatial:
    "Draw or describe labelled frames, directions and geometry; include an exported view or artifact reference.",
  derivation:
    "Reconstruct the mathematics with every symbol, sign, substitution and unit; include one limiting case.",
  implementation:
    "Record your implementation artifact and actual independent test inputs/results. A draft alone is not an executed test.",
  diagnosis:
    "Introduce an unfamiliar fault, show the evidence that locates it, repair it and record the regression result.",
  transfer:
    "Solve a changed mechanism/task without the original worked steps, then record a later independent retrieval attempt.",
};
export type ProjectReview = {
  at: number;
  reviewer: string;
  kind: "self" | "independent";
  revision: number;
  ratings: Record<ProjectDimension, number>;
  rationale: string;
  implementationObserved: boolean;
  transferObserved: boolean;
};
export type ProjectRecord = {
  drafts: Partial<Record<ProjectDimension, string>>;
  draftRevision: number;
  submittedAt: number | null;
  submittedRevision: number | null;
  reviews: ProjectReview[];
};
export type ProjectPortfolio = {
  version: 1;
  projects: Record<string, ProjectRecord>;
  threshold: number;
};
export const emptyProjectRecord = (): ProjectRecord => ({
  drafts: {},
  draftRevision: 0,
  submittedAt: null,
  submittedRevision: null,
  reviews: [],
});
export const emptyProjectPortfolio = (): ProjectPortfolio => ({
  version: 1,
  projects: {},
  threshold: 90,
});
export function projectReviewSummary(record: ProjectRecord, threshold = 90) {
  const latest = record.reviews.reduce<ProjectReview | undefined>(
      (last, r) => (!last || r.at >= last.at ? r : last),
      undefined,
    ),
    coverage = projectDimensions.filter(
      (d) => !!record.drafts[d]?.trim(),
    ).length,
    score = latest
      ? projectDimensions.reduce(
          (sum, d) => sum + ((projectWeights[d] * latest.ratings[d]) / 4) * 100,
          0,
        )
      : null,
    delayed =
      !!latest &&
      record.submittedAt !== null &&
      latest.at - record.submittedAt >= 86400000,
    gates = {
      currentEvidence:
        !!latest &&
        latest.revision === record.draftRevision &&
        record.submittedRevision === record.draftRevision,
      independent: latest?.kind === "independent",
      allDimensions:
        !!latest && projectDimensions.every((d) => latest.ratings[d] >= 3),
      implementation: !!latest?.implementationObserved,
      transfer: !!latest?.transferObserved,
      delayed,
    };
  const candidate =
    coverage === 6 &&
    score !== null &&
    score >= threshold &&
    Object.values(gates).every(Boolean);
  return {
    latest,
    coverage,
    score,
    gates,
    candidate,
    label: !latest
      ? "Not reviewed"
      : !gates.currentEvidence
        ? "Evidence changed since review"
        : candidate
          ? "Reported review meets rubric · verification required"
          : latest.kind === "self"
            ? "Self-review only"
            : "Independent review reported · further evidence needed",
  };
}
export function loadProjectPortfolio(raw: string | null): ProjectPortfolio {
  const out = emptyProjectPortfolio();
  try {
    const v = JSON.parse(raw || "null");
    if (v?.version !== 1) return out;
    if (Number.isFinite(v.threshold) && v.threshold >= 80 && v.threshold <= 100)
      out.threshold = v.threshold;
    for (let id = 1; id <= 7; id++) {
      const p = v.projects?.[id];
      if (!p || typeof p !== "object") continue;
      const record = emptyProjectRecord();
      if (Number.isSafeInteger(p.draftRevision) && p.draftRevision >= 0)
        record.draftRevision = p.draftRevision;
      if (Number.isSafeInteger(p.submittedRevision) && p.submittedRevision >= 0)
        record.submittedRevision = p.submittedRevision;
      for (const d of projectDimensions)
        if (typeof p.drafts?.[d] === "string")
          record.drafts[d] = p.drafts[d].slice(0, 20000);
      if (Number.isFinite(p.submittedAt) && p.submittedAt >= 0)
        record.submittedAt = p.submittedAt;
      if (Array.isArray(p.reviews))
        record.reviews = p.reviews.filter(
          (r: ProjectReview) =>
            r &&
            Number.isFinite(r.at) &&
            r.at >= 0 &&
            Number.isSafeInteger(r.revision) &&
            r.revision >= 0 &&
            typeof r.reviewer === "string" &&
            r.reviewer.trim().length > 0 &&
            r.reviewer.length <= 120 &&
            ["self", "independent"].includes(r.kind) &&
            typeof r.rationale === "string" &&
            r.rationale.trim().length > 0 &&
            r.rationale.length <= 5000 &&
            typeof r.implementationObserved === "boolean" &&
            typeof r.transferObserved === "boolean" &&
            projectDimensions.every(
              (d) =>
                Number.isInteger(r.ratings?.[d]) &&
                r.ratings[d] >= 0 &&
                r.ratings[d] <= 4,
            ),
        );
      out.projects[id] = record;
    }
  } catch {}
  return out;
}
