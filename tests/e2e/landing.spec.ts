import { expect, test } from "@playwright/test";
import { sampleTotals, startSample, tileValue, toDashboard, trackErrors } from "./helpers";

test("@perf opening scene finishes and buttons are clickable within 3.5 s", async ({ page }) => {
  const errs = trackErrors(page);
  const t0 = Date.now();
  await page.goto("/");
  await expect(page.getByTestId("opening")).toHaveAttribute("data-phase", "final", { timeout: 3500 });
  await expect(page.getByTestId("try-sample")).toBeEnabled();
  await expect(page.getByTestId("use-own")).toBeEnabled();
  await page.getByTestId("try-sample").click({ trial: true });
  expect(Date.now() - t0).toBeLessThan(3500 + 1500); // + page load margin
  expect(errs).toEqual([]);
});

test("@perf try with sample data reaches slide 1 in under 5 s", async ({ page }) => {
  const errs = trackErrors(page);
  const t0 = Date.now();
  await page.goto("/");
  await page.getByTestId("try-sample").click();
  await expect(page.getByTestId("story")).toBeVisible({ timeout: 5000 });
  expect(Date.now() - t0).toBeLessThan(5000);
  await expect(page.getByTestId("story")).toHaveAttribute("data-slide", "intro");
  expect(errs).toEqual([]);
});

test("sample data shows the known totals and the demo pill", async ({ page }) => {
  await startSample(page);
  await toDashboard(page);
  await expect(page.getByTestId("demo-pill")).toBeVisible();
  expect(await tileValue(page, "likes")).toBe(sampleTotals.likes);
  expect(await tileValue(page, "followers")).toBe(sampleTotals.followers);
  expect(await tileValue(page, "following")).toBe(sampleTotals.following);
  expect(await tileValue(page, "advertisers")).toBe(sampleTotals.advertisers);
});

test("reduced motion jumps straight to the final opening frame", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByTestId("opening")).toHaveAttribute("data-phase", "final", { timeout: 1000 });
});

test("guide shows the JSON warning", async ({ page }) => {
  await page.goto("/guide");
  await expect(page.getByTestId("json-warning")).toBeVisible();
});

test("dashboard with no data redirects to the open screen", async ({ page }) => {
  await page.goto("/dashboard/people");
  await expect(page.getByTestId("cleared")).toBeVisible();
});
