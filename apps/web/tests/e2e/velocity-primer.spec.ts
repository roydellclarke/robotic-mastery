import { test, expect } from "@playwright/test";
test("first-principles velocity lesson connects geometry, sensitivity and time", async ({
  page,
}) => {
  await page.goto("/?lesson=23");
  await expect(page.locator(".adept-letter")).toHaveText([
    "A · Analogy",
    "D · Diagram",
    "E · Example",
    "P · Plain English",
    "T · Technical explanation",
  ]);
  await expect(page.getByTestId("single-vx")).toHaveText("-1.0000 m/s");
  await expect(page.getByTestId("single-vy")).toHaveText("0.0000 m/s");
  await page.getByRole("button", { name: "0°", exact: true }).click();
  await expect(page.getByTestId("single-vx")).toHaveText("0.0000 m/s");
  await expect(page.getByTestId("single-vy")).toHaveText("1.0000 m/s");
  await page
    .getByRole("slider", { name: "Single-link angular velocity" })
    .fill("-0.5");
  await expect(page.getByTestId("single-vy")).toHaveText("-1.0000 m/s");
  await page.getByRole("button", { name: "Reset velocity example" }).click();
  await expect(page.getByTestId("single-vx")).toHaveText("-1.0000 m/s");
  await page
    .getByRole("slider", { name: "Derivative angular increment" })
    .fill("0.001");
  await expect(page.getByTestId("difference-slope")).toContainText(
    "-2.000000 m/rad",
  );
  await page.getByLabel("Your prediction", { exact: true }).selectOption("1");
  await page.getByRole("button", { name: "Check velocity intuition" }).click();
  await expect(
    page.getByRole("status", { name: "Velocity intuition feedback" }),
  ).toContainText("Revisit the direction");
  await page.getByLabel("Your prediction", { exact: true }).selectOption("0");
  await page.getByRole("button", { name: "Check velocity intuition" }).click();
  await expect(
    page.getByRole("status", { name: "Velocity intuition feedback" }),
  ).toContainText("Correct.");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("visualizations and controls stay together at normal desktop and mobile zoom", async ({
  page,
}) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
    { width: 390, height: 667 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/?lesson=23");
    const unit = page.getByTestId("velocity-interaction");
    await unit.scrollIntoViewIfNeeded();
    await unit.evaluate((el) => {
      const r = el.getBoundingClientRect();
      window.scrollBy(0, r.top - 80);
    });
    const visual = await page.getByTestId("velocity-visual").boundingBox(),
      controls = await page.getByTestId("velocity-controls").boundingBox();
    expect(visual).not.toBeNull();
    expect(controls).not.toBeNull();
    expect(controls!.y - (visual!.y + visual!.height)).toBeLessThanOrEqual(12);
    expect(controls!.y).toBeGreaterThanOrEqual(visual!.y + visual!.height);
    expect(visual!.y).toBeGreaterThanOrEqual(60);
    expect(controls!.y + controls!.height).toBeLessThan(viewport.height);
    expect(
      await page
        .getByTestId("velocity-visual")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await page
      .getByRole("slider", { name: "Single-link joint angle" })
      .fill("0");
    await expect(page.getByTestId("single-vy")).toHaveText("1.0000 m/s");
    const diff = page.getByTestId("derivative-interaction");
    await diff.scrollIntoViewIfNeeded();
    const table = await diff.locator("table").boundingBox(),
      slider = await page
        .getByRole("slider", { name: "Derivative angular increment" })
        .boundingBox();
    expect(slider!.y - (table!.y + table!.height)).toBeLessThan(90);
    await page.goto("/?view=mastery");
    await page
      .getByRole("button", { name: /4. Singularity diagnosis/ })
      .click();
    const workshop = page.getByTestId("workshop-interaction");
    await workshop.scrollIntoViewIfNeeded();
    await workshop.evaluate((el) => {
      const r = el.getBoundingClientRect();
      window.scrollBy(0, r.top - 80);
    });
    const plot = await workshop.locator("svg").boundingBox(),
      fields = await page.getByTestId("workshop-controls").boundingBox();
    expect(fields!.y - (plot!.y + plot!.height)).toBeLessThanOrEqual(14);
    expect(plot!.y).toBeGreaterThanOrEqual(60);
    expect(fields!.y + fields!.height).toBeLessThan(viewport.height);
    await page
      .getByRole("button", { name: "Straighten elbow", exact: true })
      .click();
    await expect(page.getByText("∞ — singular", { exact: true })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});
