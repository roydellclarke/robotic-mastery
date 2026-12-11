import { test, expect } from "@playwright/test";

test("spatial controls collapse to enlarge the viewport without resetting the experiment", async ({
  page,
}) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 667 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/?view=spatial&lab=frame-change");
    await page.getByRole("button", { name: "Experiment", exact: true }).click();
    await page.locator(".spatial-canvas canvas").waitFor();
    await page
      .getByRole("button", { name: "Orientation controls", exact: true })
      .click();
    await page.getByLabel("Spatial yaw exact", { exact: true }).fill("90");
    const before = await page.getByTestId("spatial-local").textContent(),
      height = (await page.locator(".spatial-canvas").boundingBox())!.height;
    const hide = page.getByRole("button", {
      name: "Hide 3D controls",
      exact: true,
    });
    await expect(hide).toHaveAttribute("aria-expanded", "true");
    await hide.click();
    const show = page.getByRole("button", {
      name: "Show 3D controls",
      exact: true,
    });
    await expect(show).toHaveAttribute("aria-expanded", "false");
    await expect(
      page.locator(".spatial-controls .scene-control-panel"),
    ).toBeHidden();
    expect(
      (await page.locator(".spatial-canvas").boundingBox())!.height,
    ).toBeGreaterThan(height + 100);
    await expect(page.locator(".spatial-canvas canvas")).toBeVisible();
    await expect(page.getByTestId("spatial-local")).toHaveText(before!);
    // Keyboard users can restore the panel, and the original parameter remains intact.
    await show.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByLabel("Spatial yaw exact", { exact: true }),
    ).toHaveValue("90");
    await expect(page.getByTestId("spatial-local")).toHaveText(before!);
    expect((await page.locator(".spatial-canvas").boundingBox())!.height).toBe(
      height,
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("legacy robot and frame laboratories retain their state when controls are hidden", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Laboratories(?:\s+2)?$/ }).click();
  await page
    .getByRole("slider", { name: "Joint 1 angle", exact: true })
    .fill("60");
  const height = (await page.locator(".lab-panel .scene").boundingBox())!
    .height;
  await page
    .getByRole("button", { name: "Hide 3D controls", exact: true })
    .click();
  await expect(page.locator(".joint-controls")).toBeHidden();
  await expect(page.locator(".simulation-toolbar")).toBeHidden();
  await expect(page.locator(".lab-panel canvas")).toBeVisible();
  expect(
    (await page.locator(".lab-panel .scene").boundingBox())!.height,
  ).toBeGreaterThan(height + 100);
  await page
    .getByRole("button", { name: "Show 3D controls", exact: true })
    .click();
  await expect(
    page.getByRole("slider", { name: "Joint 1 angle", exact: true }),
  ).toHaveValue("60");
  await page
    .getByRole("button", { name: "Coordinate frames", exact: true })
    .click();
  await page
    .getByRole("slider", { name: "yaw rotation", exact: true })
    .fill("90");
  await page
    .getByRole("button", { name: "Hide 3D controls", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Show 3D controls", exact: true })
    .click();
  await expect(
    page.getByRole("slider", { name: "yaw rotation", exact: true }),
  ).toHaveValue("90");
});
