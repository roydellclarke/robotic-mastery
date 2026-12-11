import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("joint controls update equations, experiment persists and frames work", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1512, height: 1100 });
  await page.goto("/");
  await page
    .getByRole("button", { name: /^Laboratories(?:\s+2)?$/ })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "From equations to intuition." }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible({ timeout: 15000 });
  await page.screenshot({
    path: "../../tmp/academy-robot.png",
    fullPage: true,
  });
  const before = await page.getByTestId("position-0").innerText();
  await page.getByLabel("Joint 1 angle").fill("0");
  await expect(page.getByTestId("position-0")).not.toHaveText(before);
  await page.getByRole("button", { name: "Experiment", exact: true }).click();
  await expect(page.locator(".prediction-mask")).toBeVisible();
  await page.getByLabel("Predicted X coordinate").fill("1.5");
  await page.getByRole("button", { name: "Compare & record" }).click();
  await expect(page.locator(".status")).toContainText("Prediction error");
  await expect(page.locator(".prediction-mask")).toBeHidden();
  await page.reload();
  await page.getByRole("button", { name: "My progress", exact: true }).click();
  await expect(
    page.getByText("1 prediction experiments recorded.", { exact: false }),
  ).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export progress" }).click();
  const download = await downloadPromise;
  const exported = JSON.parse(await readFile((await download.path())!, "utf8"));
  expect(exported.evidence).toHaveLength(1);
  expect(exported.evidence[0].actual).toBeCloseTo(
    1.5 + Math.cos((55 * Math.PI) / 180),
    8,
  );
  await page
    .getByRole("button", { name: /^Laboratories(?:\s+2)?$/ })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Coordinate frames", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Coordinate frame explorer" }),
  ).toBeVisible();
  await page.getByLabel("roll rotation").fill("60");
  await page.getByLabel("z translation").fill("1.25");
  await page.getByRole("button", { name: "Equations", exact: false }).click();
  await expect(page.getByTestId("position-2")).toHaveText("1.250");
  await page.getByLabel("Camera view").selectOption("Top");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "../../tmp/academy-desktop.png",
    fullPage: true,
  });
});
test("mobile layout keeps lab usable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Toggle navigation", exact: true })
    .click();
  await page
    .getByRole("button", { name: /^Laboratories(?:\s+2)?$/ })
    .first()
    .click();
  await expect(page.locator("canvas")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.screenshot({
    path: "../../tmp/academy-mobile.png",
    fullPage: true,
  });
});

test("all 50 lessons have real reading materials, practice and code", async ({
  page,
}) => {
  test.setTimeout(90000);
  const { lessons } = await import("../../lib/curriculum");
  const courseMaterials = JSON.parse(
    await readFile("lib/course-materials.json", "utf8"),
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  for (const lesson of lessons) {
    await page.getByRole("button", { name: "Curriculum", exact: true }).click();
    const phase = page.locator(".curriculum-details").nth(lesson.phase);
    if ((await phase.getAttribute("open")) === null)
      await phase.locator("summary").click();
    await phase.getByRole("button").filter({ hasText: lesson.title }).click();
    const materials = page.getByRole("article", { name: "Course materials" });
    await expect(
      materials.getByRole("heading", { name: lesson.title, exact: true }),
    ).toBeVisible();
    await expect(
      materials.getByText(courseMaterials[lesson.id].why, { exact: true }),
    ).toBeVisible();
    await expect(materials.locator("#worked-example")).toContainText(
      courseMaterials[lesson.id].example.result,
    );
    await expect(materials.locator("#python-reference pre")).toContainText(
      courseMaterials[lesson.id].python.split("\n")[0],
    );
    await expect(materials.locator(".adept-letter")).toHaveText([
      "A · Analogy",
      "D · Diagram",
      "E · Example",
      "P · Plain English",
      "T · Technical explanation",
    ]);
    await expect(
      materials.getByRole("img", { name: /Concept diagram:/ }),
    ).toBeVisible();
    await expect(
      materials.getByText("Where the analogy stops:", { exact: true }),
    ).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
  }
});

test("practice feedback, notes persistence and study libraries work", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Scalars, vectors & coordinate systems",
      exact: true,
    }),
  ).toBeVisible();
  await page.getByLabel("Your answer (m)", { exact: true }).fill("5");
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("differs");
  await page.getByLabel("Your answer (m)", { exact: true }).fill("7");
  await page.getByRole("button", { name: "Check answer", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("matches");
  const note =
    "Components depend on the frame; the vector length stays seven metres.";
  await page
    .getByLabel("Your explanation, uncertainties and next experiment")
    .fill(note);
  await page.reload();
  await expect(
    page.getByLabel("Your explanation, uncertainties and next experiment"),
  ).toHaveValue(note);
  await expect(
    page.getByText("2 practice attempts saved in this browser.", {
      exact: false,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "My progress", exact: true }).click();
  await expect(
    page.getByText("2 practice attempts · 1 lessons with saved explanations.", {
      exact: false,
    }),
  ).toBeVisible();
  const savedDownload = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export progress", exact: true })
    .click();
  const progress = JSON.parse(
    await readFile((await (await savedDownload).path())!, "utf8"),
  );
  expect(progress.version).toBe(3);
  expect(progress.lessons["1"].notes).toBe(note);
  expect(progress.lessons["1"].attempts).toBe(2);
  await page
    .getByRole("button", { name: "Python exercises", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Robotics programming workbook" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Open coding walkthrough" })
    .first()
    .click();
  await expect(page.locator("#python-reference")).toBeInViewport();
  await page.getByRole("button", { name: "Assessments", exact: true }).click();
  await page.getByRole("button", { name: "Work this problem" }).first().click();
  await expect(page.locator("#practice")).toBeInViewport();
  await page.getByRole("button", { name: "Projects", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Build and explain", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Curriculum", exact: true }).click();
  await page
    .locator(".curriculum-details")
    .nth(2)
    .getByRole("button")
    .filter({ hasText: "Two-link forward kinematics" })
    .click();
  await page
    .getByRole("button", { name: "Interactive lab", exact: true })
    .click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Read lesson", exact: true }).click();
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator("#worked-example")).toContainText(
    "Tool position is (1.5,1,0)",
  );
});

test("course materials are usable on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("article", { name: "Course materials" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.screenshot({
    path: "../../tmp/course-materials-mobile.png",
    fullPage: true,
  });
});

test("Modern Robotics source pack opens directly and checks independent constraints", async ({
  page,
}) => {
  await page.goto("/?lesson=7");
  await expect(
    page.getByRole("heading", {
      name: "Rigid bodies, joints & degrees of freedom",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Modern Robotics source study" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Read the official transcript" }),
  ).toHaveCount(5);
  await expect(page.getByTestId("remaining-dof")).toHaveText("6");
  await page.getByLabel("X translation", { exact: true }).check();
  await expect(page.getByTestId("remaining-dof")).toHaveText("5");
  await page.getByLabel("Add equation 2Δx=0", { exact: true }).check();
  await expect(page.getByTestId("constraint-rank")).toHaveText("1");
  await expect(page.getByTestId("remaining-dof")).toHaveText("5");
  const first = page.locator(".source-question").first();
  await first.getByRole("radio", { name: "3", exact: true }).check();
  await first
    .getByRole("button", { name: "Check reasoning 1", exact: true })
    .click();
  await expect(first.getByRole("status")).toContainText("Correct.");
  await page
    .getByRole("button", { name: "Reset restrictions", exact: true })
    .click();
  await expect(page.getByTestId("remaining-dof")).toHaveText("6");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page
    .locator("#modern-robotics-study")
    .screenshot({ path: "../../tmp/modern-robotics-source-study.png" });
});

test("video library supports search, playback links, bookmarks and lesson navigation", async ({
  page,
}) => {
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<p>External video player placeholder for automated tests.</p>",
    }),
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/?view=videos");
  await expect(
    page.getByRole("heading", { name: "Robotics video library", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".video-card")).toHaveCount(117);
  const indexDownload = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export video index", exact: true })
    .click();
  const index = JSON.parse(
    await readFile((await (await indexDownload).path())!, "utf8"),
  );
  expect(index.entries).toHaveLength(117);
  expect(index.source.pagesChecked).toBe(110);
  await page
    .getByLabel("Video chapter")
    .selectOption("Chapter 4 Forward Kinematics");
  await expect(page.locator(".video-card")).toHaveCount(4);
  await page.getByLabel("Video format").selectOption("video");
  await expect(page.locator(".video-card")).toHaveCount(3);
  await page.getByLabel("Video chapter").selectOption("All chapters");
  await page.getByLabel("Video format").selectOption("all");

  await expect(page.locator(".video-dialog iframe")).toHaveCount(0);
  await page
    .getByLabel("Search robotics videos")
    .fill("homogeneous transformation");
  await expect(page.locator(".video-card")).toHaveCount(1);
  await page
    .getByRole("button", {
      name: "Play 3.3.1. Homogeneous Transformation Matrices",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Robotics video player" }),
  ).toBeVisible();
  await expect(page.locator(".video-dialog iframe")).toHaveAttribute(
    "src",
    "https://www.youtube-nocookie.com/embed/vlb3P7arbkU",
  );
  await page
    .getByRole("button", { name: "Close video player", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Robotics video player" }),
  ).toBeHidden();
  await page
    .getByRole("button", {
      name: "Bookmark 3.3.1. Homogeneous Transformation Matrices",
      exact: true,
    })
    .click();
  await page.reload();
  await page.getByLabel("Bookmarked only", { exact: true }).check();
  await expect(page.locator(".video-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Lesson 14", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Homogeneous transformation matrices",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Browse videos for this lesson", exact: true })
    .click();
  await expect(page.locator(".video-result-bar")).toContainText(
    "Related to lesson 14",
  );
  await page
    .getByRole("button", { name: "Show all lessons", exact: true })
    .click();
  await page.getByLabel("Video collection").selectOption("supplemental");
  await expect(page.locator(".video-card")).toHaveCount(7);
  await expect(
    page
      .getByText("Historical ROS 2 Foxy tutorial (2021).", { exact: false })
      .first(),
  ).toBeVisible();
  await page.screenshot({
    path: "../../tmp/video-library-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.screenshot({
    path: "../../tmp/video-library-mobile.png",
    fullPage: true,
  });
});
