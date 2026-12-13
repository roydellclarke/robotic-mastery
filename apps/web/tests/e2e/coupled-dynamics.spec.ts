import { test, expect } from "@playwright/test";
test("coupled load propagation and sampled model-based control expose the actual state", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?view=dynamics");
  const a = page.getByRole("region", {
    name: "Coupled dynamics and control laboratories",
  });
  await expect(a.getByTestId("dynamics-live")).toContainText("21.58200");
  await a.getByLabel("Dynamics parameter").selectOption("m2");
  await a.getByLabel("Link 2 mass (kg)", { exact: true }).fill("2");
  await expect(a.getByTestId("dynamics-live")).toContainText("37.27800");
  await expect(
    a.getByRole("table", { name: "Recursive Newton Euler passes" }),
  ).toContainText("7.84800");
  await a.getByLabel("Dynamics experiment").selectOption("control");
  await a
    .getByRole("button", { name: "Match controller model to plant" })
    .click();
  await expect(
    a.getByText(/controller model masses \[1.00000, 2.00000\]/),
  ).toBeVisible();
  await a.getByLabel("Dynamics time progress", { exact: true }).fill("1");
  await expect(a.getByTestId("dynamics-live")).toContainText("t=4.00000");
  await a.getByLabel("Dynamics parameter").selectOption("torqueLimit");
  await a.getByLabel("Motor torque limit (N·m)", { exact: true }).fill("2");
  await expect(a.getByTestId("dynamics-live")).toContainText("SATURATED");
  await a.getByLabel("Coupled control law").selectOption("gravity");
  await expect(a.getByRole("alert")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("mobile dynamics controls stay adjacent and numerical evidence persists without grading notes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 667 });
  await page.goto("/?view=dynamics");
  const a = page.getByRole("region", {
    name: "Coupled dynamics and control laboratories",
  });
  const scene = a.getByTestId("dynamics-viewport");
  await scene.scrollIntoViewIfNeeded();
  const visual = await scene.boundingBox(),
    input = await a
      .getByLabel("Dynamics joint 1 q (rad)", { exact: true })
      .boundingBox();
  expect(input!.y - visual!.y - visual!.height).toBeLessThan(200);
  expect(input!.y + input!.height - visual!.y).toBeLessThan(667);
  await a
    .getByRole("button", { name: "Worked reconstruction", exact: true })
    .click();
  await expect(
    a.getByRole("heading", { name: "I · Fundamental insight" }),
  ).toBeVisible();
  await a
    .getByRole("button", { name: "Independent evidence", exact: true })
    .click();
  await a.getByLabel("Coupled torque answer").fill("13.734");
  await a.getByRole("button", { name: "Check coupled torque" }).click();
  await expect(a.getByRole("status")).toContainText("Case verified");
  await a
    .getByLabel("Coupled dynamics explanation")
    .fill("The shoulder supports the child's force and moment.");
  await page.reload();
  await a
    .getByRole("button", { name: "Independent evidence", exact: true })
    .click();
  await expect(a.getByLabel("Coupled dynamics explanation")).toHaveValue(
    "The shoulder supports the child's force and moment.",
  );
  await expect(
    a.getByText("1 verified cases; 1 attempts.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
