import { test, expect } from "@playwright/test";
test("six-axis pose solver exposes both errors and representation singularity without inventing a pose", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?view=pose");
  const a = page.getByRole("region", {
    name: "Six-axis full pose inverse kinematics",
  });
  await expect(a.locator("canvas")).toBeVisible({ timeout: 15000 });
  await expect(a.getByTestId("pose-final")).toContainText("converged");
  await a
    .getByRole("button", { name: "Step solver iteration", exact: true })
    .click();
  await expect(a.getByTestId("pose-live")).toContainText("Iteration 1/");
  await a
    .getByRole("button", { name: "Euler-coordinate singularity preset" })
    .click();
  await expect(a.getByTestId("pose-analytical")).toContainText(
    "representation singularity",
  );
  await expect(a.getByTestId("pose-final")).toContainText("converged");
  await a
    .getByRole("button", { name: "Distant unreachable pose preset" })
    .click();
  await expect(a.getByTestId("pose-final")).not.toContainText("converged");
  await a.getByRole("button", { name: "Reset pose experiment" }).click();
  await expect(a.getByTestId("pose-analytical")).toContainText("map available");
  expect(errors).toEqual([]);
});
test("mobile pose controls and independent two-field reconstruction persist", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 667 });
  await page.goto("/?view=pose");
  const a = page.getByRole("region", {
      name: "Six-axis full pose inverse kinematics",
    }),
    scene = a.getByTestId("pose-viewport");
  await scene.scrollIntoViewIfNeeded();
  const visual = await scene.boundingBox(),
    input = await a
      .getByLabel("Pose solver iteration", { exact: true })
      .boundingBox();
  expect(input!.y - visual!.y - visual!.height).toBeLessThan(190);
  expect(input!.y + input!.height - visual!.y).toBeLessThan(667);
  await a
    .getByRole("button", { name: "Worked reconstruction", exact: true })
    .click();
  await expect(
    a.getByRole("heading", { name: "I · Fundamental insight" }),
  ).toBeVisible();
  await a
    .getByRole("button", { name: "Independent evidence", exact: true })
    .click();
  await a.getByLabel("Pose angle answer").fill(String(Math.PI / 6));
  await a
    .getByLabel("Pose cost answer")
    .fill(String(Math.hypot(0.05, (0.2 * Math.PI) / 6)));
  await a.getByRole("button", { name: "Check pose reconstruction" }).click();
  await expect(a.getByRole("status")).toContainText(
    "Both relationships verified",
  );
  await a
    .getByLabel("Pose explanation")
    .fill("I must check position and rotation separately.");
  await page.reload();
  await a
    .getByRole("button", { name: "Independent evidence", exact: true })
    .click();
  await expect(a.getByLabel("Pose explanation")).toHaveValue(
    "I must check position and rotation separately.",
  );
  await expect(
    a.getByText("1 verified two-field cases; 1 attempts.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
