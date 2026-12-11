import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function open(page: import("@playwright/test").Page, lab: string) {
  await page.goto(`/?view=spatial&lab=${lab}`);
  await page.getByRole("button", { name: "Experiment", exact: true }).click();
  await expect(page.locator(".spatial-canvas canvas")).toBeVisible();
}

test("all eight matrix labs show their own teaching, actual 3D scene and live mathematics", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const { transformIds } = await import("../../lib/transforms");
  const { transformLessons } = await import("../../lib/transform-lessons");
  for (const id of transformIds) {
    await page.goto(`/?view=spatial&lab=${id}`);
    await expect(
      page.getByRole("heading", {
        name: transformLessons[id].title,
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByText(transformLessons[id].why, { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Worked derivation", exact: true })
      .click();
    await expect(
      page.getByText(transformLessons[id].example[0], { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Experiment", exact: true }).click();
    await expect(page.locator(".spatial-canvas canvas")).toBeVisible();
    await expect(
      page.getByRole("table", { name: "Matrix A", exact: true }),
    ).toBeVisible();
    await expect(
      page.locator(".transform-academy").getByRole("alert"),
    ).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("linear maps, translation, scaling, shear and reflection expose distinct invariants", async ({
  page,
}) => {
  await open(page, "linear");
  await page
    .getByRole("spinbutton", { name: "Matrix entry 1 2", exact: true })
    .fill(".5");
  await expect(page.getByTestId("matrix-output")).toHaveText(
    "[1.250, 0.500, 0.250]",
  );
  await expect(page.getByTestId("matrix-origin")).toHaveText(
    "[0.000, 0.000, 0.000]",
  );
  await page
    .getByText("Presets, camera, overlays and precision", { exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Singular matrix preset (lab 5)",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("matrix-classification")).toHaveText(
    "Singular linear map",
  );
  await open(page, "translation");
  await page.getByLabel("Translation 2 exact", { exact: true }).fill("-.5");
  await expect(page.getByTestId("matrix-origin")).toHaveText(
    "[1.000, -0.500, 0.000]",
  );
  await expect(page.getByTestId("matrix-output")).toHaveText(
    "[2.000, 0.000, 0.250]",
  );
  await open(page, "scaling");
  await page.getByLabel("Scale 1 exact", { exact: true }).fill("2");
  await expect(page.getByTestId("diagonal-angle")).toHaveText("36.870°");
  await expect(page.getByTestId("axis-angle")).toHaveText("90.000°");
  await expect(page.getByTestId("volume-factor")).toHaveText("2.000");
  await page.getByLabel("Uniform scaling", { exact: true }).check();
  await expect(page.getByTestId("volume-factor")).toHaveText("8.000");
  await expect(page.getByTestId("diagonal-angle")).toHaveText("60.000°");
  await open(page, "shear");
  await page.getByLabel("Shear 1 exact", { exact: true }).fill("1");
  await expect(page.getByTestId("matrix-determinant")).toHaveText("1.000");
  await expect(page.getByTestId("axis-angle")).toHaveText("45.000°");
  await expect(page.getByTestId("matrix-classification")).toHaveText(
    "Nonorthogonal map",
  );
  await open(page, "reflection");
  await expect(page.getByTestId("matrix-determinant")).toHaveText("-1.000");
  await page.getByLabel("Compare proper rotation", { exact: true }).check();
  await expect(page.getByTestId("matrix-determinant")).toHaveText("1.000");
  await expect(page.getByTestId("matrix-classification")).toHaveText(
    "Proper rotation",
  );
});

test("rotation columns and transpose reversal connect geometry to the displayed matrices", async ({
  page,
}) => {
  await open(page, "columns");
  await page.getByLabel("Matrix yaw exact", { exact: true }).fill("90");
  await expect(page.getByTestId("matrix-output")).toHaveText(
    "[-0.500, 1.000, 0.250]",
  );
  await page
    .getByLabel("Highlighted matrix column", { exact: true })
    .selectOption("1");
  await expect(page.getByTestId("selected-column")).toContainText(
    "[-1.000, 0.000, 0.000]",
  );
  await expect(page.getByTestId("matrix-output")).toHaveText(
    "[-0.500, 1.000, 0.250]",
  );
  await expect(page.getByTestId("column-sum")).toContainText(
    "[-0.500, 1.000, 0.250]",
  );
  await open(page, "orthogonality");
  await page.getByLabel("Matrix yaw exact", { exact: true }).fill("60");
  await expect(page.getByTestId("transpose-error")).toContainText("0.000 m");
  await page
    .getByLabel("Nonorthogonal shear comparison", { exact: true })
    .check();
  await page
    .getByRole("button", { name: "Input point / weights", exact: true })
    .click();
  await page.getByLabel("Input point 1 exact", { exact: true }).fill("1");
  await page.getByLabel("Input point 2 exact", { exact: true }).fill("0");
  await page.getByLabel("Input point 3 exact", { exact: true }).fill("0");
  await page.getByRole("button", { name: "Map controls", exact: true }).click();
  await page.getByLabel("Apply transpose after map", { exact: true }).check();
  await expect(page.getByTestId("transpose-result")).toHaveText(
    "Aᵀ(A p) = [1.000, 0.800, 0.000] m.",
  );
  await expect(page.getByTestId("transform-hud")).toContainText(
    "[1.000, 0.800, 0.000]",
  );
});

test("matrix timeline, camera and collapsible controls preserve the authoritative state on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 667 });
  await open(page, "rotation");
  const unit = page.getByTestId("transform-interaction");
  await unit.scrollIntoViewIfNeeded();
  await unit.evaluate((el) => {
    const r = el.getBoundingClientRect();
    window.scrollBy(0, r.top - 70);
  });
  const visual = await page.locator(".spatial-canvas").boundingBox(),
    controls = await page.getByTestId("transform-controls").boundingBox();
  expect(controls!.y - (visual!.y + visual!.height)).toBeLessThan(5);
  expect(controls!.y + controls!.height).toBeLessThan(667);
  await page.getByLabel("Matrix timeline", { exact: true }).fill("1");
  await expect(page.getByTestId("matrix-output")).toHaveText(
    "[-0.500, 1.000, 0.250]",
  );
  await page
    .getByRole("button", { name: "Step matrix backward", exact: true })
    .click();
  await expect(page.getByLabel("Matrix timeline", { exact: true })).toHaveValue(
    "0.95",
  );
  await page
    .getByRole("button", { name: "Step matrix forward", exact: true })
    .click();
  await expect(page.getByLabel("Matrix timeline", { exact: true })).toHaveValue(
    "1",
  );
  const output = await page.getByTestId("matrix-output").textContent();
  await page
    .getByRole("button", { name: "Hide 3D controls", exact: true })
    .click();
  await expect(page.locator(".spatial-control-tabs")).toBeHidden();
  expect(
    (await page.locator(".spatial-canvas").boundingBox())!.height,
  ).toBeGreaterThan(visual!.height + 100);
  await page
    .getByRole("button", { name: "Show 3D controls", exact: true })
    .click();
  await expect(page.getByTestId("matrix-output")).toHaveText(output!);
  await page
    .getByText("Presets, camera, overlays and precision", { exact: true })
    .click();
  await page
    .getByLabel("Matrix projection", { exact: true })
    .selectOption("orthographic");
  await page
    .getByLabel("Matrix camera view", { exact: true })
    .selectOption("Top");
  await expect(page.getByTestId("matrix-output")).toHaveText(output!);
  await page
    .getByRole("button", { name: "Reset matrix lab", exact: true })
    .click();
  await expect(page.getByTestId("matrix-output")).toHaveText(
    "[1.000, 0.500, 0.250]",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("matrix predictions and transfer evidence persist and extend existing progress export", async ({
  page,
}) => {
  await page.goto("/?view=spatial&lab=scaling");
  await page.evaluate(() =>
    localStorage.setItem(
      "academy-lesson-v1-1",
      JSON.stringify({
        notes: "Preserve the original lesson",
        attempts: 1,
        response: "7",
        correct: true,
      }),
    ),
  );
  await page
    .getByRole("button", { name: "Mastery evidence", exact: true })
    .click();
  await page.getByLabel("Matrix prediction", { exact: true }).fill("1.728");
  await page
    .getByRole("button", { name: "Run matrix prediction", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Prediction verified");
  await page
    .getByLabel("Matrix transfer answer", { exact: true })
    .fill("2.744");
  await page
    .getByRole("button", { name: "Check matrix transfer", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Numerical transfer verified",
  );
  await page
    .getByLabel("Matrix explanation", { exact: true })
    .fill(
      "Uniform lengths double, area quadruples and volume changes cubically.",
    );
  await page
    .getByLabel("Matrix Python draft", { exact: true })
    .fill("assert volume_factor(2,2,2) == 8");
  await page.reload();
  await page
    .getByRole("button", { name: "Mastery evidence", exact: true })
    .click();
  await expect(
    page.getByLabel("Matrix explanation", { exact: true }),
  ).toHaveValue(/Uniform lengths/);
  const downloading = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export matrix evidence", exact: true })
    .click();
  const book = JSON.parse(
    await readFile((await (await downloading).path())!, "utf8"),
  );
  expect(book.attempts).toHaveLength(2);
  expect(book.attempts[1].state.scale[0]).toBeCloseTo(1.4, 12);
  await page.getByRole("button", { name: "My progress", exact: true }).click();
  const combined = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export progress", exact: true })
    .click();
  const progress = JSON.parse(
    await readFile((await (await combined).path())!, "utf8"),
  );
  expect(progress.lessons["1"].notes).toBe("Preserve the original lesson");
  expect(progress.transforms.attempts).toHaveLength(2);
});
