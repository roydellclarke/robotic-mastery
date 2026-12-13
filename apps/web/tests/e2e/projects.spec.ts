import { test, expect } from "@playwright/test";
test("project checkpoints preserve drafts, separate self-review and invalidate changed evidence", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Projects", exact: true }).click();
  await page
    .getByText("Evidence workspace and review", { exact: true })
    .first()
    .click();
  const a = page.getByRole("region", { name: "Project 1 evidence workspace" });
  const dimensions = [
    "concept",
    "spatial",
    "derivation",
    "implementation",
    "diagnosis",
    "transfer",
  ];
  for (const d of dimensions)
    await a
      .getByLabel(`Project 1 ${d} evidence`, { exact: true })
      .fill(
        `My independently reviewable ${d} evidence with artifact and actual result.`,
      );
  await a.getByRole("button", { name: "Submit project checkpoint" }).click();
  await expect(a.getByRole("status")).toContainText("Checkpoint saved");
  await a
    .getByText("Record a self-check or an independent human review", {
      exact: true,
    })
    .click();
  await a.getByLabel("Project 1 reviewer", { exact: true }).fill("Learner");
  await a
    .getByLabel("Project 1 review rationale")
    .fill("Self-review is useful, but cannot establish independent evidence.");
  for (const d of dimensions)
    await a
      .getByLabel(`Project 1 ${d} rating`, { exact: true })
      .selectOption("4");
  await a.getByRole("button", { name: "Record project review" }).click();
  await expect(a.getByTestId("project-1-review-status")).toContainText(
    "Self-review only",
  );
  await expect(a.getByTestId("project-1-review-status")).toContainText(
    "100.0%",
  );
  await page.reload();
  await page.getByRole("button", { name: "Projects", exact: true }).click();
  await page
    .getByText("Evidence workspace and review", { exact: true })
    .first()
    .click();
  await expect(
    a.getByLabel("Project 1 implementation evidence", { exact: true }),
  ).toHaveValue(/artifact and actual result/);
  await expect(a.getByTestId("project-1-review-status")).toContainText(
    "Self-review only",
  );
  await a
    .getByLabel("Project 1 implementation evidence", { exact: true })
    .fill("Updated algorithm and regression results require fresh review.");
  await expect(a.getByTestId("project-1-review-status")).toContainText(
    "Evidence changed since review",
  );
  await expect(
    a.getByText("1 retained reviews", { exact: true }),
  ).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export project portfolio" }).click();
  expect((await download).suggestedFilename()).toBe("project-portfolio.json");
});
