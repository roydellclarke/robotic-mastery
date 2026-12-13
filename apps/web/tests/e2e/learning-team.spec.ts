import { test, expect } from "@playwright/test";
test("local specialist support works without a provider and model asks preserve a captured lesson", async ({
  page,
}) => {
  await page.route("**/api/agents", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({
        json: {
          available: true,
          reason: "Mock team configured for this test.",
        },
      });
    const data = route.request().postDataJSON();
    expect(data.use_model).toBe(true);
    expect(data.intent).toBe("mathematics");
    expect(data.lesson).toBe(24);
    expect(data.robot.l1).toBe(1.5);
    await route.fulfill({
      json: {
        mode: "adk_litellm",
        route: ["orchestrator", "mathematics", "research"],
        lesson: 24,
        answer: "Mock explanation for the captured case.",
        focus: "Read the deterministic columns.",
        next_question: "What changes at zero rate?",
        proposed_action: "open_experiment",
        numerical_state: { available: true },
      },
    });
  });
  await page.setViewportSize({ width: 390, height: 667 });
  await page.goto("/?view=team");
  const a = page.getByRole("region", { name: "Selective learning team" });
  await a.getByLabel("Team lesson").selectOption("24");
  await a.getByLabel("Team specialist").selectOption("mathematics");
  await a.getByLabel("Include original 2R lab state").check();
  await a
    .getByLabel("Specialist question")
    .fill("Why can J be nonzero when parked?");
  await a.getByRole("button", { name: "Ask configured model team" }).click();
  const reply = a.getByRole("article", { name: "Specialist response" });
  await expect(reply).toContainText("orchestrator → mathematics → research");
  await expect(
    reply.getByRole("link", { name: "Open the declared experiment" }),
  ).toHaveAttribute("href", /view=engineering|view=mastery/);
  await expect(
    a.getByRole("article", { name: "Authored local team support" }),
  ).toContainText("Plain English");
  await a.getByLabel("Team lesson").selectOption("39");
  await expect(reply).toHaveCount(0);
  await expect(a.getByLabel("Specialist question")).toHaveValue(
    "Why can J be nonzero when parked?",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("disconnected provider leaves local support and the question usable", async ({
  page,
}) => {
  await page.route("**/api/agents", (route) =>
    route.fulfill({
      json: { available: false, reason: "Provider disconnected." },
    }),
  );
  await page.goto("/?view=team");
  const a = page.getByRole("region", { name: "Selective learning team" });
  await expect(
    a.getByRole("button", { name: "Ask configured model team" }),
  ).toBeDisabled();
  await a.getByLabel("Specialist question").fill("Explain a torque sign.");
  await expect(
    a.getByRole("article", { name: "Authored local team support" }),
  ).toBeVisible();
  await expect(
    a
      .getByRole("article", { name: "Authored local team support" })
      .getByRole("img"),
  ).toBeVisible();
});
