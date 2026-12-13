import { test, expect } from "@playwright/test";
const labs = [
  "revolute",
  "prismatic",
  "planar2",
  "rrp",
  "serial3",
  "six-axis",
  "derivative",
  "partial",
  "chain",
  "second-order",
  ...Array.from({ length: 12 }, (_, i) => `j${i + 1}`),
];
test("failed dimensions offer targeted reconstruction and survive reload until a successful retry", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 667 });
  await page.goto("/?view=engineering&lab=revolute");
  const area = page.getByRole("region", {
    name: "Joint calculus and Jacobian laboratories",
  });
  const evidence = area.getByRole("button", {
    name: "Mastery evidence",
    exact: true,
  });
  await evidence.click();
  const review = area.getByRole("region", { name: "Evidence review" });
  await expect(
    review.getByText("concept: Not yet checked", { exact: true }),
  ).toBeVisible();
  await area
    .getByLabel("Scaling every vertex with the angle", { exact: true })
    .check();
  await area
    .getByRole("button", { name: "Check independent response" })
    .click();
  await expect(
    review.getByText("concept: Needs reconstruction", { exact: true }),
  ).toBeVisible();
  await review.getByRole("button", { name: "Revisit this experiment" }).click();
  await expect(area.getByTestId("engineering-position")).toBeVisible();
  await evidence.click();
  await expect(
    review.getByText("concept: Needs reconstruction", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await evidence.click();
  await review
    .getByRole("button", { name: "Retry concept", exact: true })
    .click();
  await area.getByLabel("Changing a revolute angle", { exact: true }).check();
  await area
    .getByRole("button", { name: "Check independent response" })
    .click();
  await expect(
    review.getByText("concept: Latest case verified", { exact: true }),
  ).toBeVisible();
  await expect(
    review.getByText("spatial: Not yet checked", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => {
      const book = JSON.parse(
        localStorage.getItem("academy-engineering-evidence-v1")!,
      );
      return book.attempts.map((a: { passed: boolean }) => a.passed);
    }),
  ).toEqual([false, true]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("all mechanisms calculus and J1–J12 have distinct teaching and rendered deterministic experiments", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?view=engineering");
  const area = page.getByRole("region", {
    name: "Joint calculus and Jacobian laboratories",
  });
  for (const id of labs) {
    await area
      .getByLabel("Engineering laboratory", { exact: true })
      .selectOption(id);
    await expect(
      area.getByRole("heading", { name: "W · Why this matters" }),
    ).toBeVisible();
    await area
      .getByRole("button", { name: "Worked derivation", exact: true })
      .click();
    await expect(
      area.getByRole("heading", { name: "E · Reconstruct a concrete case" }),
    ).toBeVisible();
    expect((await area.locator("article").innerText()).length).toBeGreaterThan(
      2000,
    );
    await area.getByRole("button", { name: "Experiment", exact: true }).click();
    await expect(area.getByTestId("engineering-position")).toBeVisible();
    if (id === "derivative")
      await expect(
        area.getByRole("img", { name: /Position versus joint angle/ }),
      ).toBeVisible();
    else await expect(area.locator("canvas")).toBeVisible({ timeout: 15000 });
    await expect(area.getByRole("alert")).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});
test("zero rate keeps J, acceleration contains centripetal term, perturbations converge and force power agrees", async ({
  page,
}) => {
  await page.goto("/?view=engineering&lab=j4");
  const a = page.getByRole("region", {
    name: "Joint calculus and Jacobian laboratories",
  });
  await a.getByRole("button", { name: "Experiment", exact: true }).click();
  await a.getByLabel("Joint 1 q (°)", { exact: true }).fill("0");
  await expect(a.getByTestId("engineering-acceleration")).toContainText(
    "-0.50000",
  );
  await expect(a.getByTestId("engineering-driven")).toContainText("0.00000");
  await a
    .getByLabel("Engineering control group")
    .selectOption("Joint velocities");
  await a.getByLabel("Joint 1 qd (rad/s)", { exact: true }).fill("0");
  await expect(a.getByTestId("engineering-velocity")).toContainText(
    "[0.00000, 0.00000, 0.00000]",
  );
  await expect(a.getByTestId("engineering-acceleration")).toContainText(
    "[0.00000, 0.00000, 0.00000]",
  );
  await expect(
    a.getByText("Position Jacobian · rows X/Y/Z, columns joint inputs"),
  ).toBeVisible();
  await a
    .getByLabel("Engineering laboratory", { exact: true })
    .selectOption("prismatic");
  await a.getByRole("button", { name: "Experiment", exact: true }).click();
  await a.getByLabel("Joint 1 q (m)", { exact: true }).fill("1.1");
  await expect(a.getByTestId("engineering-position")).toContainText("1.10000");
  await a
    .getByLabel("Engineering laboratory", { exact: true })
    .selectOption("j11");
  await a.getByRole("button", { name: "Experiment", exact: true }).click();
  await expect(a.getByTestId("engineering-power")).toContainText("W; τ·q̇=");
});
test("singularity, inverse residual, spatial manipulability and solver failure are visible", async ({
  page,
}) => {
  await page.goto("/?view=engineering&lab=j8");
  const a = page.getByRole("region", {
    name: "Joint calculus and Jacobian laboratories",
  });
  await a.getByRole("button", { name: "Experiment", exact: true }).click();
  await a.getByRole("button", { name: "Straight configuration" }).click();
  await expect(a.getByTestId("engineering-rank")).toContainText(
    "Task rank 1 / 2",
  );
  await a
    .getByLabel("Engineering laboratory", { exact: true })
    .selectOption("j7");
  await a.getByRole("button", { name: "Experiment", exact: true }).click();
  await a.getByLabel("Joint 1 q (°)", { exact: true }).fill("0");
  await a.getByLabel("Joint 2 q (°)", { exact: true }).fill("0");
  await a.getByLabel("Differential IK method").selectOption("inverse");
  await expect(a.getByTestId("engineering-solved-rates")).toContainText(
    "unavailable",
  );
  await a.getByLabel("Differential IK method").selectOption("pseudoinverse");
  await expect(a.getByTestId("engineering-residual")).toContainText("0.10000");
  await a
    .getByLabel("Engineering laboratory", { exact: true })
    .selectOption("j9");
  await a.getByRole("button", { name: "Experiment", exact: true }).click();
  await expect(a.getByTestId("engineering-rank")).toContainText(
    "Task rank 3 / 3",
  );
  await a.getByLabel("Manipulability task").selectOption("planar");
  await expect(a.getByTestId("engineering-rank")).toContainText("/ 2");
  await a
    .getByLabel("Engineering laboratory", { exact: true })
    .selectOption("j10");
  await a.getByRole("button", { name: "Experiment", exact: true }).click();
  await expect(a.getByTestId("engineering-ik-status")).toContainText(
    "converged",
  );
  await a.getByLabel("Target position X (m)", { exact: true }).fill("4");
  await expect(a.getByTestId("engineering-ik-status")).not.toContainText(
    "converged",
  );
  await a.getByLabel("Solver iteration").fill("1");
  await expect(a.getByText(/Current error/)).toBeVisible();
});
test("mobile controls are adjacent, collapse enlarges viewport and independent evidence persists", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 667 });
  await page.goto("/?view=engineering&lab=revolute");
  const a = page.getByRole("region", {
    name: "Joint calculus and Jacobian laboratories",
  });
  await a.getByRole("button", { name: "Experiment", exact: true }).click();
  const scene = a.getByTestId("engineering-viewport");
  await scene.scrollIntoViewIfNeeded();
  const before = await scene.boundingBox();
  const hud = await a.locator(".engineering-hud").boundingBox();
  expect(hud!.height).toBeLessThan(before!.height / 3);
  const control = await a
    .getByLabel("Joint 1 q (°)", { exact: true })
    .boundingBox();
  expect(control!.y - before!.y - before!.height).toBeLessThan(140);
  expect(control!.y + control!.height - before!.y).toBeLessThan(667);
  await a.getByRole("button", { name: "Hide 3D controls" }).click();
  expect((await scene.boundingBox())!.height).toBeGreaterThan(before!.height);
  await a.getByRole("button", { name: "Show 3D controls" }).click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await a
    .getByRole("button", { name: "Mastery evidence", exact: true })
    .click();
  await a.getByLabel("Changing a revolute angle", { exact: true }).check();
  await a.getByRole("button", { name: "Check independent response" }).click();
  await expect(a.getByRole("status")).toContainText("Verified");
  await a
    .getByLabel("Engineering explanation")
    .fill("A rigid link changes direction without changing its length.");
  await page.reload();
  await a
    .getByRole("button", { name: "Mastery evidence", exact: true })
    .click();
  await expect(a.getByLabel("Engineering explanation")).toHaveValue(
    "A rigid link changes direction without changing its length.",
  );
});

test("individual Jacobian entries explain their projected effects and J12 validates a complete independent reconstruction", async ({
  page,
}) => {
  await page.goto("/?view=engineering&lab=j5");
  const area = page.getByRole("region", {
    name: "Joint calculus and Jacobian laboratories",
  });
  await area.getByRole("button", { name: "Experiment", exact: true }).click();
  await area
    .getByRole("button", { name: "Set up the guided experiment", exact: true })
    .click();
  await area.getByLabel("Jacobian element").selectOption("1,0");
  await expect(area.getByTestId("jacobian-element-meaning")).toContainText(
    "1.20000 m/rad",
  );
  await expect(area.getByTestId("jacobian-element-meaning")).toContainText(
    "world Y",
  );
  await expect(
    area
      .getByRole("table", { name: /Position Jacobian/ })
      .locator("td.selected-column"),
  ).toHaveCount(1);
  await area
    .getByLabel("Engineering laboratory", { exact: true })
    .selectOption("j12");
  await area
    .getByRole("button", { name: "Mastery evidence", exact: true })
    .click();
  const cap = area.getByRole("article", {
    name: "Independent Jacobian capstone",
  });
  const values = [1.2, 0.8, -0.8, -0.8, 1.2, 0, -0.2, 0.6, 0.96, 0.5, -0.25],
    names = [
      "Tool X",
      "Tool Y",
      "J11",
      "J12",
      "J21",
      "J22",
      "Tool velocity X",
      "Tool velocity Y",
      "det J",
      "Inverse shoulder rate",
      "Inverse elbow rate",
    ];
  for (let i = 0; i < names.length; i++)
    await cap
      .getByLabel("Capstone " + names[i], { exact: true })
      .fill(String(values[i]));
  await cap
    .getByRole("button", { name: "Check complete reconstruction" })
    .click();
  await expect(cap.getByRole("status")).toContainText(
    "All eleven numerical relationships verified",
  );
  await page.reload();
  await area
    .getByRole("button", { name: "Mastery evidence", exact: true })
    .click();
  await expect(
    cap.getByText(
      "1 complete numerical reconstructions verified; 1 total attempts. No reading or animation credit.",
    ),
  ).toBeVisible();
});
