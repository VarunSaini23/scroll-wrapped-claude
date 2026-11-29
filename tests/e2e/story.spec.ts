import { expect, test } from "@playwright/test";
import { startSample, trackErrors } from "./helpers";

test("arrow keys, taps, pause, auto-advance and skip", async ({ page, isMobile }) => {
  const errs = trackErrors(page);
  await startSample(page);
  const story = page.getByTestId("story");
  await expect(story).toHaveAttribute("data-slide", "intro");

  // auto-advance after ~6 s
  await expect(story).not.toHaveAttribute("data-slide", "intro", { timeout: 9000 });
  const second = await story.getAttribute("data-slide");

  if (isMobile) {
    await page.getByTestId("tap-next").tap();
    await expect(story).not.toHaveAttribute("data-slide", second!);
    await page.getByTestId("tap-prev").tap();
  } else {
    await page.keyboard.press("ArrowRight");
    await expect(story).not.toHaveAttribute("data-slide", second!);
    await page.keyboard.press("ArrowLeft");
  }
  await expect(story).toHaveAttribute("data-slide", second!);

  // pause: stays on the same slide for longer than the slide duration
  if (!isMobile) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(8500);
    await expect(story).toHaveAttribute("data-slide", second!);
    await page.keyboard.press("Space");
  }

  // walk to the end; the last slide is the personality type
  for (let i = 0; i < 20; i++) {
    if ((await story.getAttribute("data-slide")) === "type") break;
    if (isMobile) await page.getByTestId("tap-next").tap();
    else await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(150);
  }
  await expect(story).toHaveAttribute("data-slide", "type");
  await expect(page.getByTestId("type-card")).toBeVisible();
  await page.getByTestId("see-dashboard").click();
  await expect(page.getByTestId("dashboard")).toBeVisible();
  expect(errs).toEqual([]);
});

test("skip goes to the dashboard", async ({ page }) => {
  await startSample(page);
  await page.getByTestId("skip").click();
  await expect(page).toHaveURL(/\/dashboard\/overview/);
});

test("all slides render with content", async ({ page }) => {
  await startSample(page);
  const story = page.getByTestId("story");
  const seen = new Set<string>();
  for (let i = 0; i < 20; i++) {
    const id = (await story.getAttribute("data-slide"))!;
    seen.add(id);
    await expect(story).not.toBeEmpty();
    if (id === "type") break;
    await page.getByTestId("tap-next").click();
    await page.waitForTimeout(120);
  }
  // sample data has every group, so all 14 slides should appear
  expect(seen.size).toBe(14);
});
