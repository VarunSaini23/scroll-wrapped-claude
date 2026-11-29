import { expect, test } from "@playwright/test";
import { resolve } from "node:path";
import { FX, openTab, tileValue, toDashboard, totals, trackErrors, upload } from "./helpers";

async function checkTotals(page: import("@playwright/test").Page, t: (typeof totals)["new"]) {
  await toDashboard(page);
  expect(await tileValue(page, "likes")).toBe(t.likes);
  expect(await tileValue(page, "followers")).toBe(t.followers);
  expect(await tileValue(page, "following")).toBe(t.following);
  expect(await tileValue(page, "advertisers")).toBe(t.advertisers);
  expect(await tileValue(page, "comments")).toBe(t.comments);
  expect(await tileValue(page, "saved")).toBe(t.saved);
}

test("new-layout zip", async ({ page }) => {
  const errs = trackErrors(page);
  await upload(page, "new-layout.zip");
  await checkTotals(page, totals.new);
  expect(errs).toEqual([]);
});

test("2-part split zip", async ({ page }) => {
  await upload(page, "split-part1.zip", "split-part2.zip");
  await checkTotals(page, totals.new);
});

test("old-layout zip", async ({ page }) => {
  await upload(page, "old-layout.zip");
  await checkTotals(page, totals.old);
});

test("unzipped folder", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Playwright can't set a directory on webkitdirectory inputs in WebKit");
  await page.goto("/open");
  await page.getByTestId("dir-input").setInputFiles(resolve(FX, "unzipped-folder"));
  await checkTotals(page, totals.new);
});

test("followers list matches notBack total", async ({ page }) => {
  await upload(page, "new-layout.zip");
  await toDashboard(page);
  await openTab(page, "followers");
  await expect(page.getByTestId("list-notback")).toHaveAttribute("data-count", String(totals.new.notBack));
});

for (const [file, code] of [
  ["html-only.zip", "html"],
  ["not-instagram.zip", "notInstagram"],
  ["corrupted.zip", "corrupt"],
] as const) {
  test(`${file} shows a friendly "${code}" error`, async ({ page }) => {
    const errs = trackErrors(page);
    await upload(page, file);
    const card = page.getByTestId("open-error");
    await expect(card).toBeVisible({ timeout: 15_000 });
    await expect(card).toHaveAttribute("data-code", code);
    if (code === "html") await expect(card).toContainText(/JSON/);
    expect(errs.filter((e) => !e.includes("Failed to load resource"))).toEqual([]);
  });
}
