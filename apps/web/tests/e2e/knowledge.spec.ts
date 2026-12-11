import { test, expect } from "@playwright/test";
test("insights search filters bookmarks notes comparisons graph edges and handbook work", async ({
  page,
}) => {
  await page.goto("/?view=knowledge");
  const a = page.getByRole("region", { name: "Insights and dependency graph" });
  await a.getByLabel("Search insights").fill("Jacobian");
  await expect(
    a.getByRole("complementary", { name: "Matching insights" }),
  ).toContainText("Jacobian");
  await a.getByLabel("Insight topic").selectOption("3");
  await a.getByLabel("Knowledge concept").selectOption("24");
  await a
    .getByRole("button", { name: "Bookmark insight", exact: true })
    .click();
  await a
    .getByLabel("Personal insight notes")
    .fill("J is sensitivity; rates turn it into velocity.");
  await a.getByRole("checkbox", { name: "Bookmarks only" }).check();
  await expect(
    a.getByRole("complementary", { name: "Matching insights" }),
  ).toContainText("1 matching concepts");
  await a
    .getByRole("button", { name: "Dependency graph", exact: true })
    .click();
  await expect(
    a.getByRole("heading", { name: "Prerequisite connections" }),
  ).toBeVisible();
  await expect(
    a.getByRole("img", { name: /Prerequisites and dependents/ }),
  ).toBeVisible();
  await a
    .getByRole("button", { name: "Select concept 6:", exact: false })
    .click();
  await expect(a.getByLabel("Knowledge concept")).toHaveValue("6");
  await a
    .getByRole("button", { name: "Competency evidence", exact: true })
    .click();
  await expect(
    a.getByText("Runner-tested implementation pending"),
  ).toBeVisible();
  const d = page.waitForEvent("download");
  await a
    .getByRole("button", { name: "Export personal study handbook" })
    .click();
  expect((await d).suggestedFilename()).toBe("robotics-study-handbook.md");
  await page.reload();
  await a.getByLabel("Knowledge concept").selectOption("24");
  await expect(a.getByLabel("Personal insight notes")).toHaveValue(
    "J is sensitivity; rates turn it into velocity.",
  );
  await expect(
    a.getByRole("button", { name: "Remove insight bookmark" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 667 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
