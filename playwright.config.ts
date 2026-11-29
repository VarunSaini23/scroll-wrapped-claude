import { defineConfig, devices } from "@playwright/test";

const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const laptop = { viewport: { width: 1440, height: 900 } };

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure" },
  webServer: {
    command: "npm run build && npm run preview -- --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: true,
    timeout: 180_000,
  },
  // Timing tests (@perf) run last, alone, so parallel browsers don't skew the numbers.
  projects: [
    { name: "chromium-laptop", grepInvert: /@perf/, use: { ...devices["Desktop Chrome"], ...laptop } },
    { name: "chromium-phone", grepInvert: /@perf/, use: { ...devices["Desktop Chrome"], ...phone } },
    { name: "webkit-laptop", grepInvert: /@perf/, use: { ...devices["Desktop Safari"], ...laptop } },
    { name: "webkit-phone", grepInvert: /@perf/, use: { ...devices["Desktop Safari"], ...phone } },
    ...(["chromium", "webkit"] as const)
      .flatMap((b) => (["laptop", "phone"] as const).map((f) => [b, f] as const))
      .map(([b, f], i, all) => ({
        name: `perf-${b}-${f}`,
        grep: /@perf/,
        fullyParallel: false,
        // chain them so only one browser runs at a time
        dependencies: i === 0 ? ["chromium-laptop", "chromium-phone", "webkit-laptop", "webkit-phone"] : [`perf-${all[i - 1][0]}-${all[i - 1][1]}`],
        // No tracing: snapshots add overhead to the very thing being timed. WebKit timing runs at DPR 1 because
        // Playwright's Windows WebKit has no GPU compositing, so DPR 2 costs ~2 s of software painting real Safari doesn't pay.
        use: { ...devices[b === "chromium" ? "Desktop Chrome" : "Desktop Safari"], ...(f === "phone" ? phone : laptop), trace: "off" as const, ...(b === "webkit" ? { deviceScaleFactor: 1 } : {}) },
      })),
  ],
});
