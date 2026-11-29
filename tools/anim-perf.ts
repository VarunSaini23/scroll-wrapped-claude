// Long tasks and frame times during the opening scene and story slides, in Chromium with 4x CPU slowdown.
// Usage: npm run build && npm run preview   (in another terminal), then  npx tsx tools/anim-perf.ts
import { chromium } from "playwright";

const URL_BASE = process.env.BASE_URL ?? "http://localhost:4173";
// GPU=1 uses the real GPU (closer to a phone, which rasterises on the GPU); default is headless software rendering.
const browser = await chromium.launch(process.env.GPU ? { args: ["--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--use-angle=d3d11"] } : {});
for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  const page = await browser.newPage({ viewport: vp });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  // a string, not a function: tsx would inject __name() helpers that don't exist in the page
  await page.addInitScript(`
    window.__lt = []; window.__frames = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: "longtask", buffered: true });
    let last = performance.now();
    const tick = (t) => { window.__frames.push(t - last); last = t; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  `);
  const grab = () =>
    page.evaluate(() => {
      const w = window as any;
      const f: number[] = w.__frames.slice(1);
      const lt: number[] = w.__lt;
      w.__frames = [];
      w.__lt = [];
      const sorted = [...f].sort((a, b) => a - b);
      const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
      const avg = f.reduce((a, b) => a + b, 0) / (f.length || 1);
      return { frames: f.length, avgFps: Math.round(1000 / avg), p95FrameMs: Math.round(p95), longTasks: lt };
    });

  await page.goto(URL_BASE + "/");
  await page.getByTestId("opening").waitFor();
  await grab(); // drop page-load work
  await page.getByTestId("opening").and(page.locator('[data-phase="final"]')).waitFor({ timeout: 15_000 });
  const opening = await grab();
  await page.getByTestId("try-sample").click();
  await page.getByTestId("story").waitFor();
  await page.waitForTimeout(800);
  await grab();
  for (let k = 0; k < 13; k++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(900);
  }
  const slides = await grab();
  console.log(JSON.stringify({ viewport: `${vp.width}x${vp.height}`, cpu: "4x", opening, slides }));
  await page.close();
}
await browser.close();
