import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";
import { FX, openTab, toDashboard, totals, upload } from "./helpers";

async function visitTabs(page: Page) {
  for (const id of ["people", "activity", "followers", "ads", "search", "overview"]) await openTab(page, id);
}

test("no requests to other origins during a full upload-to-dashboard run", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const foreign: string[] = [];
  const nonGet: string[] = [];
  page.on("request", (r) => {
    const u = r.url();
    if (u.startsWith("data:") || u.startsWith("blob:")) return;
    if (new URL(u).origin !== origin) foreign.push(u);
    if (r.method() !== "GET") nonGet.push(r.method() + " " + u);
  });
  await upload(page, "new-layout.zip");
  await toDashboard(page);
  await visitTabs(page);
  expect(await page.getByTestId("tile-likes").getAttribute("data-value")).toBe(String(totals.new.likes));
  expect(foreign).toEqual([]);
  expect(nonGet).toEqual([]);
});

test("works offline after first load", async ({ page, context, browserName }) => {
  test.skip(browserName === "webkit", "Playwright WebKit doesn't route offline requests to service workers");
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.goto("/open");
  await page.getByTestId("file-input").setInputFiles(resolve(FX, "new-layout.zip"));
  await toDashboard(page);
  expect(await page.getByTestId("tile-likes").getAttribute("data-value")).toBe(String(totals.new.likes));
  await visitTabs(page);
  // the sample also works offline (precached)
  await page.goto("/");
  await page.getByTestId("try-sample").click();
  await expect(page.getByTestId("story")).toBeVisible();
});
