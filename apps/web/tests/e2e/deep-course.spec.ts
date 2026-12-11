import { test, expect } from "@playwright/test";
test("deep trajectory dynamics control and ROS teaching experiments expose causal changes", async ({
  page,
}) => {
  await page.goto("/?lesson=31");
  const a = page.getByRole("article", { name: "Course materials" });
  await expect(
    a.getByRole("heading", { name: "Build the missing connections" }),
  ).toBeVisible();
  const result = a.getByTestId("physical-result");
  const initial = await result.innerText();
  await a.getByLabel("Duration T (s)", { exact: true }).fill("4");
  await expect(result).not.toHaveText(initial);
  await expect(result).toContainText("q=0.7854");
  await a.getByLabel("Time law", { exact: true }).selectOption("quintic");
  await expect(result).toContainText("q̇=0.7363");
  await page.goto("/?lesson=39");
  await expect(a.getByTestId("physical-result")).toContainText("pivot inertia");
  await a.getByLabel("Dynamics inputs").selectOption("Geometry");
  await a.getByLabel("Rod mass (kg)", { exact: true }).fill("2");
  await expect(a.getByTestId("physical-result")).toContainText("0.6667");
  await page.goto("/?lesson=43");
  await expect(a.getByTestId("physical-result")).toContainText("measured=");
  await a.getByLabel("Closed-loop feedback").uncheck();
  await expect(a.getByText(/Final error/)).toBeVisible();
  await page.goto("/?lesson=49");
  const ros = a.getByRole("region", {
    name: "ROS interface teaching simulator",
  });
  await expect(ros.getByRole("status")).toContainText("Execution unavailable");
  await ros.getByLabel("Controller active").check();
  await expect(ros.getByRole("status")).toContainText(
    "Active controller receives goal",
  );
  await ros.getByLabel("Matching joint and action names").uncheck();
  await expect(ros.getByRole("status")).toContainText("Execution unavailable");
  await page.goto("/?lesson=50");
  const cap = a.getByRole("region", {
    name: "ROS interface teaching simulator",
  });
  await expect(cap.getByRole("status")).toContainText(
    "Position tolerance satisfied",
  );
  await cap.getByLabel("Capstone target X").fill("4");
  await expect(cap.getByRole("status")).toContainText("position fails");
  await page.setViewportSize({ width: 390, height: 667 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
