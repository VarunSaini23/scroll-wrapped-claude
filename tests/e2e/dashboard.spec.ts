import { expect, test } from "@playwright/test";
import { openTab, startSample, tileValue, toDashboard, trackErrors } from "./helpers";

test.beforeEach(async ({ page }) => {
  await startSample(page);
  await toDashboard(page);
});

test("every tab renders", async ({ page }) => {
  const errs = trackErrors(page);
  for (const id of ["people", "activity", "followers", "ads", "search", "overview"]) {
    await openTab(page, id);
    await expect(page.locator(".dash-head h1")).toBeVisible();
  }
  await expect(page.getByTestId("what-we-found")).toBeVisible();
  expect(errs).toEqual([]);
});

test("people table sorts and opens the detail panel", async ({ page }) => {
  await openTab(page, "people");
  const firstCell = page.getByTestId("people-table").locator("tbody tr").first().locator("td").nth(1);
  const desc = Number((await firstCell.innerText()).replace(/,/g, ""));
  await page.getByTestId("sort-total").click(); // ascending
  await expect(firstCell).not.toHaveText(desc.toLocaleString("en-US"));
  const asc = Number((await firstCell.innerText()).replace(/,/g, ""));
  expect(asc).toBeLessThanOrEqual(desc);
  await page.getByTestId("people-table").locator("tbody tr").first().click();
  await expect(page.getByTestId("person-detail")).toBeVisible();
  await page.getByTestId("show-first").click();
  await expect(page.getByTestId("person-detail")).not.toContainText("Show first message");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("person-detail")).toBeHidden();
});

test("search finds messages with context and respects filters", async ({ page }) => {
  await openTab(page, "search");
  await page.getByTestId("search-input").fill("haha");
  await expect(page.getByTestId("search-results")).toBeVisible();
  const hits = page.getByTestId("search-hit");
  await expect(hits.first()).toBeVisible();
  await expect(hits.first().locator("mark").first()).toHaveText(/haha/i);
  await hits.first().click();
  await expect(hits.first().locator(".ctx").first()).toBeVisible();
  const total = await page.getByTestId("search-results").locator(".muted").first().innerText();
  await page.getByLabel("Kind").selectOption("reel");
  await expect(page.getByTestId("search-results").locator(".muted").first()).not.toHaveText(total);
});

test("filters change the numbers", async ({ page, isMobile }) => {
  if (isMobile) await page.getByTestId("filters-fab").click();
  const panel = page.getByTestId("filters").last();
  const allLikes = await tileValue(page, "likes");
  const allMsgs = await tileValue(page, "messages");
  const year = await panel.locator('[data-testid^="range-2"]').first().getAttribute("data-testid");
  await panel.getByTestId(year!).click();
  await expect.poll(() => tileValue(page, "likes")).toBeLessThan(allLikes);
  await panel.getByTestId("range-all").click();
  await panel.getByTestId("include-groups").click();
  await expect.poll(() => tileValue(page, "messages")).toBeGreaterThan(allMsgs);
  await panel.getByTestId("include-groups").click();
  await panel.getByTestId("exclude-select").selectOption({ index: 1 });
  await expect.poll(() => tileValue(page, "messages")).toBeLessThan(allMsgs);
  await panel.getByTestId("hide-names").click();
  await panel.getByTestId("theme-electric").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "electric");
  await panel.getByTestId("lang-hi").click();
  await panel.getByTestId("replay").click();
  await expect(page.getByTestId("story")).toBeVisible();
});
