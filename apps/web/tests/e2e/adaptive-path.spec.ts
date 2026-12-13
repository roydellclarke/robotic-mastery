import { test, expect } from "@playwright/test";
import { evidenceQuestionV2 } from "../../lib/engineering-evidence";
test("pathway prioritizes failed checks and real due retrieval while allowing exploration", async ({
  page,
}) => {
  const expected = evidenceQuestionV2("j5", "numeric", 0).expected;
  await page.addInitScript(
    ({ expected }) => {
      localStorage.setItem(
        "academy-engineering-evidence-v1",
        JSON.stringify({
          version: 1,
          attempts: [
            {
              lab: "j5",
              dimension: "numeric",
              seed: 0,
              at: 1000,
              answer: expected + 1,
              expected,
              passed: false,
              questionVersion: 2,
            },
          ],
          notes: {},
          drafts: {},
        }),
      );
      localStorage.setItem(
        "academy-spatial-retrieval-v1",
        JSON.stringify({
          version: 1,
          attempts: [
            {
              lab: "frame-change",
              seed: 0,
              at: Date.now() - 86400001,
              answer: -1,
              expected: -1,
              passed: true,
            },
          ],
        }),
      );
    },
    { expected },
  );
  await page.goto("/?view=path");
  const a = page.getByRole("region", {
    name: "Evidence-based learning pathway",
  });
  await expect(a.getByText("RECONSTRUCT", { exact: true })).toBeVisible();
  await expect(a.getByText("DUE RETRIEVAL", { exact: true })).toBeVisible();
  await expect(a.getByText(/not assessed, not failed/)).toHaveCount(2);
  await a.getByLabel("Path target lesson").selectOption("39");
  await expect(
    a.getByRole("link", { name: "Open this learning step" }).last(),
  ).toHaveAttribute("href", "/?lesson=39");
  await page.setViewportSize({ width: 390, height: 667 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await a.locator('a[href="/?view=spatial&lab=retrieval&concept=frame-change"]').click();
  await expect(page.getByLabel("Retrieval concept")).toHaveValue("frame-change");
  await expect(page.getByTestId("retrieval-schedule")).toContainText("Delayed review due");
});
