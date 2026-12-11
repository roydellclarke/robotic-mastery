import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
async function open(page: import("@playwright/test").Page, lab: string) {
  await page.goto(`/?view=spatial&lab=${lab}`);
  await page.getByRole("button", { name: "Experiment", exact: true }).click();
  if (lab !== "homogeneous-row")
    await expect(page.locator(".spatial-canvas canvas")).toBeVisible();
}

test("all advanced spatial labs have their own teaching, diagrams and actual mathematics", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const { advancedIds } = await import("../../lib/advanced-spatial");
  const { advancedLessons } =
    await import("../../lib/advanced-spatial-lessons");
  for (const id of advancedIds) {
    await page.goto(`/?view=spatial&lab=${id}`);
    await expect(
      page.getByRole("heading", {
        name: advancedLessons[id].title,
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByText(advancedLessons[id].why, { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Worked derivation", exact: true })
      .click();
    await expect(
      page.getByText(advancedLessons[id].example[0], { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Experiment", exact: true }).click();
    if (id === "homogeneous-row") {
      await expect(page.locator(".homogeneous-row-scene")).toBeVisible();
      await expect(page.locator("canvas")).toHaveCount(0);
    } else await expect(page.locator(".spatial-canvas canvas")).toBeVisible();
    await expect(
      page.locator(".advanced-academy").getByRole("alert"),
    ).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("Euler operation order and gimbal axes have the expected physical consequences", async ({
  page,
}) => {
  await open(page, "euler-order");
  await page.getByLabel("Advanced roll exact", { exact: true }).fill("90");
  await page.getByLabel("Advanced pitch exact", { exact: true }).fill("90");
  await expect(page.getByTestId("advanced-hud")).toContainText(
    "[0.500, -0.250, -1.000]",
  );
  await page
    .getByLabel("Euler application order", { exact: true })
    .selectOption("YXZ");
  await expect(page.getByTestId("advanced-hud")).toContainText(
    "[0.250, 1.000, 0.500]",
  );
  await page
    .getByText("Intermediate frames and completed-step matrices", {
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("img", {
      name: "Projected basis after step 1",
      exact: true,
    }),
  ).toBeVisible();
  await open(page, "gimbal-lock");
  await page.getByLabel("Advanced pitch exact", { exact: true }).fill("90");
  await expect(page.getByTestId("gimbal-rank")).toHaveText("2");
  await expect(page.getByTestId("gimbal-alignment")).toHaveText("-1.000");
  await page
    .getByRole("button", { name: "Yaw +10° and roll +10°", exact: true })
    .click();
  expect(
    Number(await page.getByTestId("gimbal-paired-error").textContent()),
  ).toBeLessThan(1e-12);
  await expect(
    page.getByLabel("Advanced roll exact", { exact: true }),
  ).toHaveValue("10");
  await page.getByLabel("Advanced pitch exact", { exact: true }).fill("89");
  await expect(page.getByTestId("gimbal-rank")).toHaveText("3");
});

test("quaternion normalization is explicit and sign/representation changes preserve orientation", async ({
  page,
}) => {
  await open(page, "quaternion");
  await page
    .getByLabel("Orientation input representation", { exact: true })
    .selectOption("quaternion");
  await page.getByLabel("Advanced q-z exact", { exact: true }).fill("1");
  await expect(
    page.locator(".advanced-academy").getByRole("alert"),
  ).toContainText("Normalize");
  await page
    .getByRole("button", { name: "Normalize start quaternion", exact: true })
    .click();
  await expect(
    page.locator(".advanced-academy").getByRole("alert"),
  ).toHaveCount(0);
  await expect(page.getByTestId("quaternion-sign-error")).toHaveText("0.00e+0");
  const matrix = await page
    .getByRole("table", {
      name: "Actual quaternion rotation matrix",
      exact: true,
    })
    .textContent();
  await page
    .getByText("Worked presets, camera and overlays", { exact: true })
    .click();
  await page
    .getByRole("button", { name: "Negate current quaternion", exact: true })
    .click();
  await expect(
    page.getByRole("table", {
      name: "Actual quaternion rotation matrix",
      exact: true,
    }),
  ).toHaveText(matrix!);
  await page
    .getByLabel("Orientation input representation", { exact: true })
    .selectOption("axis-angle");
  await expect(
    page.getByLabel("Advanced axis-angle exact", { exact: true }),
  ).toHaveValue("90");
  await expect(
    page.getByRole("table", {
      name: "Actual quaternion rotation matrix",
      exact: true,
    }),
  ).toHaveText(matrix!);
});

test("SLERP and NLERP compare angle progression and shortest-path endpoint signs", async ({
  page,
}) => {
  await open(page, "slerp");
  await page.getByLabel("Advanced timeline", { exact: true }).fill("0.25");
  await expect(page.getByTestId("slerp-travel")).toHaveText("30.000°");
  await expect(page.getByTestId("nlerp-travel")).toHaveText("27.796°");
  const before = await page
    .getByRole("table", {
      name: "Actual quaternion rotation matrix",
      exact: true,
    })
    .textContent();
  await page
    .getByText("Worked presets, camera and overlays", { exact: true })
    .click();
  await page
    .getByRole("button", { name: "Negate target quaternion", exact: true })
    .click();
  await expect(
    page.getByLabel("Advanced timeline", { exact: true }),
  ).toHaveValue("0.25");
  await expect(
    page.getByRole("table", {
      name: "Actual quaternion rotation matrix",
      exact: true,
    }),
  ).toHaveText(before!);
  await expect(
    page.getByText("Target sign corrected to shorter hemisphere", {
      exact: true,
    }),
  ).toBeVisible();
});

test("homogeneous points, directions, matrix blocks and rectangular chaining remain distinct", async ({
  page,
}) => {
  await open(page, "homogeneous-coordinates");
  await page
    .getByLabel("Advanced variable group", { exact: true })
    .selectOption("translation");
  await page.getByLabel("Homogeneous role", { exact: true }).selectOption("0");
  await page.getByLabel("Advanced origin-x exact", { exact: true }).fill("2");
  await expect(page.getByTestId("homogeneous-output")).toHaveText(
    "[1.000, 0.500, 0.250, 0.000]",
  );
  await page.getByLabel("Homogeneous role", { exact: true }).selectOption("1");
  await expect(page.getByTestId("homogeneous-output")).toHaveText(
    "[3.000, 0.500, 0.250, 1.000]",
  );
  await open(page, "homogeneous-transform");
  await page.getByLabel("Advanced yaw exact", { exact: true }).fill("90");
  await page
    .getByLabel("Advanced variable group", { exact: true })
    .selectOption("point");
  await page.getByLabel("Advanced point-y exact", { exact: true }).fill("0");
  await page.getByLabel("Advanced point-z exact", { exact: true }).fill("0");
  await expect(page.getByTestId("homogeneous-output")).toHaveText(
    "[1.000, 1.000, 0.000, 1.000]",
  );
  await page
    .getByLabel("Homogeneous matrix block", { exact: true })
    .selectOption("translation");
  await expect(
    page
      .getByRole("table", { name: "Actual homogeneous transform", exact: true })
      .locator(".selected-column"),
  ).toHaveCount(3);
  await page
    .getByLabel("Homogeneous matrix block", { exact: true })
    .selectOption("row");
  await expect(
    page
      .getByRole("table", { name: "Actual homogeneous transform", exact: true })
      .locator(".selected-column"),
  ).toHaveCount(4);
  await page.getByLabel("Advanced timeline", { exact: true }).fill("0");
  await expect(page.getByTestId("homogeneous-output")).toHaveText(
    "[1.000, 0.000, 0.000, 1.000]",
  );
  await open(page, "homogeneous-row");
  const polygon = await page
    .locator(".homogeneous-row-scene polygon")
    .last()
    .getAttribute("points");
  await page.getByLabel("Preserve homogeneous row", { exact: true }).uncheck();
  await expect(page.getByTestId("row-compatibility")).toContainText(
    "Direct chain blocked",
  );
  await expect(page.getByTestId("row-output")).toContainText("2×1");
  expect(
    await page
      .locator(".homogeneous-row-scene polygon")
      .last()
      .getAttribute("points"),
  ).toBe(polygon);
  await page.getByLabel("Preserve homogeneous row", { exact: true }).check();
  await expect(page.getByTestId("row-compatibility")).toContainText(
    "Direct chain valid",
  );
  await expect(page.getByTestId("row-output")).toContainText("3×1");
});

test("frame composition rotates relative offsets and its 2R extension keeps link lengths fixed", async ({
  page,
}) => {
  await open(page, "composition");
  await page
    .getByLabel("Advanced variable group", { exact: true })
    .selectOption("angles");
  await page.getByLabel("Advanced yaw exact", { exact: true }).fill("90");
  await expect(page.getByTestId("composition-origin")).toHaveText(
    "[1.000, 1.000, 0.000]",
  );
  await expect(page.getByTestId("naive-translations")).toHaveText(
    "[2.000, 0.000, 0.000]",
  );
  await page.getByLabel("Fixed-link 2R chain", { exact: true }).check();
  await expect(page.getByTestId("composition-link-lengths")).toHaveText(
    "1.200, 0.800",
  );
  await page.getByLabel("Advanced child-yaw exact", { exact: true }).fill("90");
  await expect(page.getByTestId("composition-link-lengths")).toHaveText(
    "1.200, 0.800",
  );
  await expect(page.getByTestId("composition-origin")).toHaveText(
    "[-0.800, 1.200, 0.000]",
  );
});

test("advanced controls remain adjacent and collapsible on mobile; evidence and previous records persist", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 667 });
  await open(page, "slerp");
  const unit = page.getByTestId("advanced-interaction");
  await unit.scrollIntoViewIfNeeded();
  await unit.evaluate((el) => {
    const r = el.getBoundingClientRect();
    window.scrollBy(0, r.top - 70);
  });
  const visual = await page.locator(".spatial-canvas").boundingBox(),
    controls = await page.getByTestId("advanced-controls").boundingBox();
  expect(controls!.y - (visual!.y + visual!.height)).toBeLessThan(5);
  expect(controls!.y + controls!.height).toBeLessThan(667);
  await page
    .getByRole("button", { name: "Hide 3D controls", exact: true })
    .click();
  expect(
    (await page.locator(".spatial-canvas").boundingBox())!.height,
  ).toBeGreaterThan(visual!.height + 100);
  await page
    .getByRole("button", { name: "Show 3D controls", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Mastery evidence", exact: true })
    .click();
  await page.getByLabel("Advanced prediction", { exact: true }).fill("30");
  await page
    .getByRole("button", { name: "Run advanced prediction", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Prediction verified");
  await page
    .getByLabel("Advanced explanation", { exact: true })
    .fill(
      "SLERP angle tracks u linearly for fixed endpoints, while NLERP does not.",
    );
  await page.reload();
  await page
    .getByRole("button", { name: "Mastery evidence", exact: true })
    .click();
  await expect(
    page.getByLabel("Advanced explanation", { exact: true }),
  ).toHaveValue(/SLERP angle/);
  const downloading = page.waitForEvent("download");
  await page
    .getByRole("button", {
      name: "Export advanced spatial evidence",
      exact: true,
    })
    .click();
  const book = JSON.parse(
    await readFile((await (await downloading).path())!, "utf8"),
  );
  expect(book.attempts[0].progress).toBe(0.25);
  expect(book.attempts[0].passed).toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
