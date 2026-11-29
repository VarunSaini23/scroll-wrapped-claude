import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { sampleTotals, startSample } from "./helpers";

test("share card downloads as a 1080x1920 PNG with names hidden", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones use the native share sheet");
  await startSample(page);
  await page.keyboard.press("Space"); // pause
  await page.getByTestId("share-btn").click();
  await expect(page.getByTestId("share-sheet")).toBeVisible();
  await expect(page.getByTestId("hide-names-card")).toBeChecked();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("share-go").click()]);
  expect(dl.suggestedFilename()).toMatch(/^scroll-wrapped-.+\.png$/);
  const buf = readFileSync(await dl.path());
  expect(buf.subarray(1, 4).toString()).toBe("PNG");
  expect(buf.readUInt32BE(16)).toBe(1080);
  expect(buf.readUInt32BE(20)).toBe(1920);
  // fonts loaded before render
  expect(await page.evaluate(() => document.fonts.check("700 40px 'Space Grotesk'"))).toBe(true);
  // owner name must not appear in the hidden-name card preview
  await expect(page.getByTestId("share-sheet")).not.toContainText(sampleTotals.owner);
});
