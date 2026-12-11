import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("mastery sequence supports distinct diagnostics, derivation, transfer and saved evidence", async ({
  page,
}) => {
  await page.goto("/?view=mastery");
  await expect(
    page.getByRole("heading", { name: "Robotics mastery workshop" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Derivation checks", exact: true })
    .click();
  await page.getByLabel("Derivation answer").selectOption("0");
  await page
    .getByRole("button", { name: "Check construction", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Relative angle");
  await page.getByLabel("Derivation answer").selectOption("1");
  await page
    .getByRole("button", { name: "Check construction", exact: true })
    .click();
  await page
    .getByLabel("Derivation explanation")
    .fill("Sum world-frame projections; link two inherits q1 before q2.");
  await page
    .getByRole("button", { name: "Troubleshooting", exact: true })
    .click();
  await page.getByLabel("Fault diagnosis").selectOption("model");
  await page.getByLabel("Repaired regression result").fill("1");
  await page
    .getByRole("button", { name: "Verify diagnosis and regression" })
    .click();
  await expect(page.getByRole("status")).toContainText("Diagnosis confirmed");
  await page
    .getByRole("button", { name: "Independent challenge", exact: true })
    .click();
  const value = 0.97 * Math.cos(0.29) + 0.79 * Math.cos(0.29 + 0.58);
  await page.getByLabel("Independent numerical answer").fill(String(value));
  await page.getByRole("button", { name: "Submit independent answer" }).click();
  await expect(page.getByRole("status")).toContainText("Correct within");
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Transfer demonstrated · retention pending",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Relative angle treated as world angle", { exact: false }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await expect(page.getByText("Explanation: saved, ungraded")).toBeVisible();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export workshop evidence" }).click();
  const download = await downloading;
  const saved = JSON.parse(await readFile((await download.path())!, "utf8"));
  expect(
    saved.attempts.some(
      (a: { kind: string; passed: boolean }) =>
        a.kind === "transfer" && a.passed,
    ),
  ).toBe(true);
  expect(saved.explanations.fk).toContain("world-frame");
  await page.getByRole("button", { name: /2. Inverse kinematics/ }).click();
  await page
    .getByRole("button", { name: "Learn & experiment", exact: true })
    .click();
  await page.getByLabel("Target x", { exact: true }).fill("5");
  await expect(
    page.getByText("Unreachable: target outside the workspace annulus"),
  ).toBeVisible();
  await page.getByRole("button", { name: /4. Singularity diagnosis/ }).click();
  await page
    .getByRole("button", { name: "Straighten elbow", exact: true })
    .click();
  await expect(page.getByText("∞ — singular", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("Python submission reports actual runner results", async ({ page }) => {
  test.skip(
    process.env.ACADEMY_TEST_DOCKER !== "1",
    "Requires the opt-in Docker API",
  );
  await page.goto("/?view=mastery");
  await page
    .getByRole("button", { name: "Python practice", exact: true })
    .click();
  await page
    .getByLabel("Python source")
    .fill(
      "import math\ndef forward_kinematics(q1,q2,l1,l2):\n return [l1*math.cos(q1)+l2*math.cos(q1+q2),l1*math.sin(q1)+l2*math.sin(q1+q2)]",
    );
  await page
    .getByRole("button", { name: "Run Python tests", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Execution: passed" }),
  ).toBeVisible({ timeout: 20000 });
});

test("Python unavailable response preserves the draft and reports no pass", async ({
  page,
}) => {
  await page.route("**/api/code", async (route) => {
    await route.fulfill({
      json:
        route.request().method() === "GET"
          ? { available: false, reason: "Runner disabled" }
          : { status: "unavailable", error: "Runner disabled" },
    });
  });
  await page.goto("/?view=mastery");
  await page
    .getByRole("button", { name: "Python practice", exact: true })
    .click();
  await page.getByLabel("Python source").fill("# My saved FK implementation");
  await page
    .getByRole("button", { name: "Run Python tests", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Execution: unavailable" }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "Python practice", exact: true })
    .click();
  await expect(page.getByLabel("Python source")).toHaveValue(
    "# My saved FK implementation",
  );
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await expect(page.getByText("Python implementation: pending")).toBeVisible();
});
