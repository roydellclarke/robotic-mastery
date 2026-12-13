import { describe, it, expect } from "vitest";
import {
  emptyProjectPortfolio,
  emptyProjectRecord,
  projectDimensions,
  projectReviewSummary,
  loadProjectPortfolio,
  type ProjectReview,
} from "../lib/project-portfolio";
describe("project evidence and reported independent review gates", () => {
  it("does not turn drafts, self-ratings or a high score into mastery or delayed evidence", () => {
    const record = emptyProjectRecord();
    expect(projectReviewSummary(record).score).toBeNull();
    for (const d of projectDimensions)
      record.drafts[d] = "Artifact and reproduced evidence";
    record.submittedAt = 1000;
    record.submittedRevision = 0;
    const review: ProjectReview = {
      at: 2000,
      revision: 0,
      reviewer: "Learner",
      kind: "self",
      rationale: "Self-review of evidence",
      implementationObserved: true,
      transferObserved: true,
      ratings: {
        concept: 4,
        spatial: 4,
        derivation: 4,
        implementation: 4,
        diagnosis: 4,
        transfer: 4,
      },
    };
    record.reviews.push(review);
    expect(projectReviewSummary(record)).toMatchObject({
      score: 100,
      candidate: false,
      label: "Self-review only",
    });
    record.reviews.push({
      ...review,
      at: 3000,
      kind: "independent",
      reviewer: "Reviewer",
    });
    expect(projectReviewSummary(record).candidate).toBe(false);
    record.reviews.push({
      ...review,
      at: 86401001,
      kind: "independent",
      reviewer: "Reviewer",
    });
    expect(projectReviewSummary(record).candidate).toBe(true);
    expect(projectReviewSummary(record).label).toContain(
      "verification required",
    );
    record.draftRevision = 1;
    expect(projectReviewSummary(record).label).toBe(
      "Evidence changed since review",
    );
    record.draftRevision = 0;
    record.reviews.push({
      ...review,
      at: 86401002,
      kind: "independent",
      ratings: { ...review.ratings, implementation: 2 },
    });
    expect(projectReviewSummary(record).candidate).toBe(false);
  });
  it("uses the latest review and preserves valid evidence without trusting malformed ratings", () => {
    const book = emptyProjectPortfolio(),
      p = emptyProjectRecord();
    p.drafts.derivation = "My derivation";
    book.projects[3] = p;
    expect(loadProjectPortfolio(JSON.stringify(book))).toEqual(book);
    p.reviews.push({
      at: 1,
      revision: 0,
      reviewer: "",
      kind: "self",
      rationale: "",
      implementationObserved: false,
      transferObserved: false,
      ratings: {} as ProjectReview["ratings"],
    });
    expect(
      loadProjectPortfolio(JSON.stringify(book)).projects[3].reviews,
    ).toHaveLength(0);
    expect(loadProjectPortfolio("corrupt")).toEqual(emptyProjectPortfolio());
  });
});
