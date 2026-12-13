import { test, expect } from "@playwright/test";
test("DH orders and independent POE update actual WebGL frames without camera changing numerical state", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?view=planning&lab=dh");
  const a = page.getByRole("region", {
    name: "Kinematic modelling and trajectory laboratories",
  });
  await expect(a.locator("canvas")).toBeVisible({ timeout: 15000 });
  const before = await a.getByTestId("planning-live").innerText();
  await a.getByLabel("DH convention", { exact: true }).selectOption("modified");
  await expect(a.getByTestId("planning-live")).not.toHaveText(before);
  await a.getByLabel("DH parameter", { exact: true }).selectOption("a");
  const origin = await a.getByTestId("planning-live").innerText();
  await a.getByLabel("DH a (m)", { exact: true }).fill("0.4");
  await expect(a.getByTestId("planning-live")).not.toHaveText(origin);
  const after = await a.getByTestId("planning-live").innerText();
  await a.getByLabel("Planning camera").selectOption("Top");
  await expect(a.getByTestId("planning-live")).toHaveText(after);
  await a.getByLabel("Planning laboratory").selectOption("poe");
  await a.getByLabel("POE joint", { exact: true }).selectOption({ value: "2" });
  await a.getByLabel("POE joint 3 (rad)", { exact: true }).fill("1.5");
  await expect(a.getByTestId("planning-live")).toContainText(
    /e-1[3456] m|0.00e\+0 m/,
  );
  await a
    .getByRole("button", { name: "Worked reconstruction", exact: true })
    .click();
  await expect(
    a.getByRole("heading", { name: "I · Fundamental insight" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("workspace distinguishes position and orientation; Cartesian path rejects inner-hole crossing", async ({
  page,
}) => {
  await page.goto("/?view=planning&lab=workspace");
  const a = page.getByRole("region", {
    name: "Kinematic modelling and trajectory laboratories",
  });
  await a
    .getByRole("button", { name: "Reach without every orientation" })
    .click();
  await expect(a.getByTestId("planning-live")).toContainText(
    "chosen direction feasible",
  );
  await a.getByLabel("Workspace phi (rad)", { exact: true }).fill("3.14");
  await expect(a.getByTestId("planning-live")).toContainText(
    "chosen direction infeasible",
  );
  await expect(a.getByTestId("planning-live")).toContainText(
    "Position reachable",
  );
  await a.getByLabel("Planning laboratory").selectOption("trajectory");
  await a.getByLabel("Planning control group").selectOption("Endpoints");
  await a.getByRole("button", { name: "Inner-hole crossing preset" }).click();
  await expect(a.getByTestId("planning-live")).toContainText(
    "Unreachable Cartesian waypoint",
  );
  await expect(a.getByTestId("planning-validation")).toContainText(
    "sampled violations",
  );
  await a.getByLabel("Trajectory space").selectOption("joint");
  await expect(a.getByTestId("planning-live")).toContainText("q̇");
  await a.getByLabel("Trajectory duration (s)", { exact: true }).fill("6");
  await expect(a.getByTestId("planning-validation")).toContainText(
    "All sampled checks passed",
  );
  await expect(a.getByTestId("planning-derivatives")).toContainText("0.98175");
  await a.getByRole("button", { name: "Play trajectory", exact: true }).click();
  await expect(
    a.getByRole("button", { name: "Pause trajectory", exact: true }),
  ).toBeVisible();
  await a
    .getByRole("button", { name: "Pause trajectory", exact: true })
    .click();
  await a.getByRole("button", { name: "Reset planning experiment" }).click();
  await expect(
    a.getByLabel("Trajectory progress", { exact: true }),
  ).toHaveValue("0");
});
test("mobile diagram controls remain together; independent evidence reloads and exports additively", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 667 });
  await page.goto("/?view=planning&lab=dh");
  const a = page.getByRole("region", {
    name: "Kinematic modelling and trajectory laboratories",
  });
  const scene = a.getByTestId("planning-viewport"),
    param = a.getByLabel("DH joint 1 (rad)", { exact: true });
  await scene.scrollIntoViewIfNeeded();
  const visual = await scene.boundingBox(),
    control = await param.boundingBox();
  expect(control!.y - visual!.y - visual!.height).toBeLessThan(200);
  expect(control!.y + control!.height - visual!.y).toBeLessThan(667);
  await a
    .getByRole("button", { name: "Independent evidence", exact: true })
    .click();
  await a.getByLabel("Planning numerical answer").fill("0.6");
  await a.getByRole("button", { name: "Check planning response" }).click();
  await expect(a.getByRole("status")).toContainText("Case verified");
  await a
    .getByLabel("Planning explanation")
    .fill("The local X displacement is carried into world Y.");
  await page.reload();
  await a
    .getByRole("button", { name: "Independent evidence", exact: true })
    .click();
  await expect(a.getByLabel("Planning explanation")).toHaveValue(
    "The local X displacement is carried into world Y.",
  );
  await expect(
    a.getByText("1 verified cases; 1 total attempts.", { exact: true }),
  ).toBeVisible();
  const download = page.waitForEvent("download");
  await a.getByRole("button", { name: "Export planning evidence" }).click();
  expect((await download).suggestedFilename()).toBe("planning-evidence.json");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
