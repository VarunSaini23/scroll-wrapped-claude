import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export const FX = resolve(import.meta.dirname, "../fixtures");
export const totals = JSON.parse(readFileSync(resolve(FX, "totals.json"), "utf8"));
export const sampleTotals = JSON.parse(readFileSync(resolve(FX, "sample-totals.json"), "utf8"));

/** Collect console errors and page errors so specs can assert none happened. */
export function trackErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errs.push("console: " + m.text());
  });
  return errs;
}

export async function startSample(page: Page) {
  await page.goto("/");
  await page.getByTestId("try-sample").click();
  await expect(page.getByTestId("story")).toBeVisible();
}

export async function upload(page: Page, ...files: string[]) {
  await page.goto("/open");
  await page.getByTestId("file-input").setInputFiles(files.map((f) => resolve(FX, f)));
}

export async function toDashboard(page: Page) {
  await expect(page.getByTestId("story")).toBeVisible({ timeout: 20_000 });
  await page.getByTestId("skip").click();
  await expect(page.getByTestId("dashboard")).toBeVisible();
}

export async function tileValue(page: Page, id: string): Promise<number> {
  return Number(await page.getByTestId("tile-" + id).getAttribute("data-value"));
}

/** Switch dashboard tab with client-side navigation (a reload would drop the in-memory data). */
export async function openTab(page: Page, id: string) {
  const chip = page.getByTestId("tab-" + id);
  if (await chip.isVisible()) await chip.click();
  else await page.locator(".dash-side .tab", { hasText: new RegExp(id === "ads" ? "Ads" : id === "search" ? "Search" : id, "i") }).first().click();
  await expect(page).toHaveURL(new RegExp("/dashboard/" + id));
}