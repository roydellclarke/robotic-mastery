import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("moving a reference frame preserves the physical point; camera and timeline remain separate", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?view=spatial&lab=frame-change");
  await expect(
    page.getByRole("heading", {
      name: "Change coordinates without moving the object",
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Experiment", exact: true }).click();
  await expect(page.locator(".spatial-canvas canvas")).toBeVisible();
  await expect(page.locator(".spatial-academy").getByRole("alert")).toHaveCount(
    0,
  );
  await expect(page.getByTestId("spatial-world")).toHaveText(
    "[2.000, 1.000, 0.500]",
  );
  await page
    .getByRole("button", { name: "Orientation controls", exact: true })
    .click();
  await page.getByLabel("Spatial yaw exact", { exact: true }).fill("90");
  await expect(page.getByTestId("spatial-local")).toHaveText(
    "[1.000, -1.000, 0.500]",
  );
  await expect(page.getByTestId("spatial-world")).toHaveText(
    "[2.000, 1.000, 0.500]",
  );
  await page
    .getByText("Camera, overlays and exact presets", { exact: true })
    .click();
  const local = await page.getByTestId("spatial-local").textContent();
  await page.getByLabel("Spatial camera view").selectOption("Top");
  await page.getByLabel("Spatial projection").selectOption("orthographic");
  await page.getByLabel("Show spatial axes").uncheck();
  await expect(page.getByTestId("spatial-local")).toHaveText(local!);
  await page
    .getByRole("button", { name: "Origin onto object", exact: true })
    .click();
  await expect(page.getByTestId("spatial-local")).toHaveText(
    "[0.000, 0.000, 0.000]",
  );
  await expect(page.getByTestId("spatial-world")).toHaveText(
    "[2.000, 1.000, 0.500]",
  );
  await page
    .getByRole("button", { name: "Step spatial forward", exact: true })
    .click();
  await expect(
    page.getByLabel("Spatial timeline", { exact: true }),
  ).toHaveValue("0.05");
  await page
    .getByRole("button", { name: "Step spatial backward", exact: true })
    .click();
  await expect(
    page.getByLabel("Spatial timeline", { exact: true }),
  ).toHaveValue("0");
  await page.getByLabel("Spatial timeline", { exact: true }).fill("0.5");
  await expect(
    page.getByLabel("Spatial yaw exact", { exact: true }),
  ).toHaveValue("135");
  await page
    .getByRole("button", { name: "Play spatial animation", exact: true })
    .click();
  await expect
    .poll(async () =>
      Number(
        await page.getByLabel("Spatial timeline", { exact: true }).inputValue(),
      ),
    )
    .toBeGreaterThan(0.52);
  await page
    .getByRole("button", { name: "Pause spatial animation", exact: true })
    .click();
  const stopped = await page
    .getByLabel("Spatial timeline", { exact: true })
    .inputValue();
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  await expect(
    page.getByLabel("Spatial timeline", { exact: true }),
  ).toHaveValue(stopped);
  await page
    .getByRole("button", { name: "Reset spatial lab", exact: true })
    .click();
  await expect(
    page.getByLabel("Spatial timeline", { exact: true }),
  ).toHaveValue("0");
  await expect(page.getByTestId("spatial-local")).toHaveText(
    "[1.000, 1.000, 0.500]",
  );
  expect(errors).toEqual([]);
});

test("handedness distinguishes reflection from order reversal, and physical pivots give different centre paths", async ({
  page,
}) => {
  await page.goto("/?view=spatial&lab=handedness");
  await page.getByRole("button", { name: "Experiment", exact: true }).click();
  await expect(page.getByTestId("spatial-determinant")).toContainText(
    "1.000 · right-handed",
  );
  await expect(page.getByTestId("spatial-cross")).toHaveText(
    "[0.000, 0.000, 1.000]",
  );
  await page.getByLabel("Reverse cross-product order", { exact: true }).check();
  await expect(page.getByTestId("spatial-cross")).toHaveText(
    "[0.000, 0.000, -1.000]",
  );
  await expect(page.getByTestId("spatial-determinant")).toContainText(
    "1.000 · right-handed",
  );
  await page.getByLabel("Reflect X basis axis", { exact: true }).check();
  await expect(page.getByTestId("spatial-determinant")).toContainText(
    "-1.000 · left-handed",
  );
  await expect(page.getByTestId("spatial-cross")).toHaveText(
    "[0.000, 0.000, 1.000]",
  );
  await page
    .getByRole("button", {
      name: "3. Position, orientation and rotation pivots",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Experiment", exact: true }).click();
  await page
    .getByRole("button", { name: "Orientation controls", exact: true })
    .click();
  await page.getByLabel("Spatial yaw exact", { exact: true }).fill("90");
  await expect(page.getByTestId("spatial-world")).toHaveText(
    "[3.000, 1.000, 0.500]",
  );
  await page
    .getByLabel("Rotation pivot", { exact: true })
    .selectOption("world");
  await expect(page.getByTestId("spatial-world")).toHaveText(
    "[-1.000, 3.000, 0.500]",
  );
  await expect(
    page.getByRole("table", { name: "Live spatial transformation matrix" }),
  ).toBeVisible();
});

test("spatial formative evidence persists and extends progress export without overwriting learner records", async ({
  page,
}) => {
  await page.goto("/?view=spatial");
  await page.evaluate(() =>
    localStorage.setItem(
      "academy-lesson-v1-1",
      JSON.stringify({
        notes: "Existing learner explanation",
        attempts: 2,
        response: "7",
        correct: true,
      }),
    ),
  );
  await page
    .getByRole("button", { name: "Mastery evidence", exact: true })
    .click();
  await page.getByLabel("Spatial prediction", { exact: true }).fill("9");
  await page
    .getByRole("button", { name: "Run predicted experiment", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Compare your prediction",
  );
  await page.getByLabel("Spatial prediction", { exact: true }).fill("-1");
  await page
    .getByRole("button", { name: "Run predicted experiment", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Prediction verified");
  await page.getByLabel("Spatial diagnosis", { exact: true }).selectOption("1");
  await page
    .getByRole("button", { name: "Check diagnosis", exact: true })
    .click();
  await page
    .getByLabel("Spatial transfer answer", { exact: true })
    .fill("-1.7");
  await page
    .getByRole("button", { name: "Check spatial transfer", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Numerical transfer verified",
  );
  await page
    .getByLabel("Spatial explanation", { exact: true })
    .fill(
      "Subtract the origin, then project onto local unit axes; the point stays fixed in the world.",
    );
  await page
    .getByLabel("Spatial Python draft", { exact: true })
    .fill("assert local_to_world(local) == world_point");
  await page
    .getByRole("button", { name: "Bookmark insight", exact: true })
    .click();
  await page.reload();
  await page
    .getByRole("button", { name: "Mastery evidence", exact: true })
    .click();
  await expect(
    page.getByLabel("Spatial explanation", { exact: true }),
  ).toHaveValue(/Subtract the origin/);
  await expect(
    page.getByLabel("Spatial Python draft", { exact: true }),
  ).toHaveValue(/assert local_to_world/);
  await expect(
    page.getByText("Implementation: draft saved, ungraded", { exact: true }),
  ).toBeVisible();
  const downloading = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export spatial evidence", exact: true })
    .click();
  const book = JSON.parse(
    await readFile((await (await downloading).path())!, "utf8"),
  );
  expect(book.attempts).toHaveLength(4);
  expect(book.attempts[0].passed).toBe(false);
  expect(book.attempts[3].snapshot.translation).toEqual([0.5, 0, 0]);
  expect(book.attempts[3].snapshot.point[0]).toBeCloseTo(2.2, 12);
  expect(book.attempts[3].snapshot.yaw).toBeCloseTo(Math.PI / 2, 12);
  expect(book.bookmarks).toEqual(["coordinates"]);
  await page.getByRole("button", { name: "My progress", exact: true }).click();
  const progressDownload = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export progress", exact: true })
    .click();
  const progress = JSON.parse(
    await readFile((await (await progressDownload).path())!, "utf8"),
  );
  expect(progress.lessons["1"].notes).toBe("Existing learner explanation");
  expect(progress.spatial.attempts).toHaveLength(4);
});

test("spatial controls and rendered experiment fit together on desktop and a short mobile viewport", async ({
  page,
}) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 667 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/?view=spatial");
    await page.getByRole("button", { name: "Experiment", exact: true }).click();
    const interaction = page.getByTestId("spatial-interaction");
    await interaction.scrollIntoViewIfNeeded();
    await interaction.evaluate((el) => {
      const box = el.getBoundingClientRect();
      window.scrollBy(0, box.top - 70);
    });
    const visual = await page.locator(".spatial-canvas").boundingBox(),
      controls = await page.getByTestId("spatial-controls").boundingBox();
    expect(controls!.y - (visual!.y + visual!.height)).toBeLessThan(5);
    expect(visual!.y).toBeGreaterThanOrEqual(60);
    expect(controls!.y + controls!.height).toBeLessThan(viewport.height);
    await page.getByLabel("Spatial X exact", { exact: true }).fill("2");
    await expect(page.getByTestId("spatial-local")).toHaveText(
      "[0.000, 1.000, 0.500]",
    );
    await expect(page.getByTestId("spatial-hud")).toContainText(
      "[0.000, 1.000, 0.500]",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});
