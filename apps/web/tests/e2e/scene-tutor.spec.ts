import { test, expect } from "@playwright/test";
test("3D questions capture the exact scene, show scoped answers and flag subsequent scene changes", async ({
  page,
}) => {
  let sent: any = null;
  await page.route("**/api/scene-tutor", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({
        json: { available: true, model: "browser-test-model" },
      });
    sent = route.request().postDataJSON();
    await route.fulfill({
      json: {
        answer:
          "At zero angular rate the velocity vanishes; the geometric column remains nonzero.",
        focus: "Compare velocity with the selected Jacobian column.",
        model: "browser-test-model",
        suggestedAction: "guided-experiment",
      },
    });
  });
  await page.goto("/?view=engineering&lab=j3");
  const a = page.getByRole("region", {
    name: "Joint calculus and Jacobian laboratories",
  });
  await a.getByRole("button", { name: "Experiment", exact: true }).click();
  await expect(
    page.getByRole("complementary", {
      name: "What to take from this experiment",
    }),
  ).toBeVisible();
  const tutor = page.getByRole("region", { name: "Ask about this 3D view" });
  await tutor
    .getByRole("button", {
      name: "What am I supposed to notice here?",
      exact: true,
    })
    .click();
  await tutor
    .getByRole("button", { name: "Ask the professor", exact: true })
    .click();
  await expect(
    tutor.getByText(
      "At zero angular rate the velocity vanishes; the geometric column remains nonzero.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(sent.context.labId).toBe("j3");
  expect(sent.context.parameters.qd).toEqual([0.5]);
  expect(sent.context.results.jacobian.length).toBe(3);
  await a
    .getByLabel("Engineering control group")
    .selectOption("Joint velocities");
  await a.getByLabel("Joint 1 qd (rad/s)", { exact: true }).fill("0");
  await expect(
    tutor.getByText(
      "The scene has changed since the last answer. Ask again to discuss the current state.",
    ),
  ).toBeVisible();
  await tutor
    .getByRole("button", { name: "Load the concept demonstration" })
    .click();
  await expect(a.getByTestId("engineering-velocity")).toContainText(
    "[0.00000, 0.00000, 0.00000]",
  );
  await page.setViewportSize({ width: 390, height: 667 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("spatial experiments explain what to notice and pass their actual matrices to the tutor", async ({
  page,
}) => {
  let sent: any = null;
  await page.route("**/api/scene-tutor", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({
        json: { available: true, model: "browser-test-model" },
      });
    sent = route.request().postDataJSON();
    return route.fulfill({
      json: {
        answer: "Compare the actual pose with its matrix.",
        focus: "The current point",
        model: "browser-test-model",
        suggestedAction: null,
      },
    });
  });
  for (const lab of ["coordinates", "shear", "gimbal-lock", "composition"]) {
    await page.goto("/?view=spatial&lab=" + lab);
    await page.getByRole("button", { name: "Experiment", exact: true }).click();
    await expect(
      page.getByRole("complementary", {
        name: "What to take from this experiment",
      }),
    ).toBeVisible();
    const t = page.getByRole("region", { name: "Ask about this 3D view" });
    await t
      .getByLabel("Question about the 3D view")
      .fill("Explain what changed and which result proves it.");
    await t
      .getByRole("button", { name: "Ask the professor", exact: true })
      .click();
    await expect(
      t.getByText("Compare the actual pose with its matrix.", { exact: true }),
    ).toBeVisible();
    expect(sent.context.labId).toBe(lab);
    expect(Object.keys(sent.context.parameters).length).toBeGreaterThan(4);
    expect(Object.keys(sent.context.results).length).toBeGreaterThan(3);
  }
});
