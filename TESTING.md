# Testing report

All numbers are from a Windows laptop (headless Chromium / Playwright WebKit). The production build was served with `npm run preview`.

Summary: **52/52 unit tests pass. E2E: 90 pass, 6 skipped by design, 0 fail.**

## Automated: unit (Vitest, `npm test`): 52 tests ✅

| Plan item | Status | Where |
|---|---|---|
| `fixMetaText`: emoji, Hindi, Tamil, ASCII, already-correct, chars > 255 (plus genuine Latin-1) | ✅ | `tests/unit/parse.test.ts` |
| Matchers: new layout, old layout, split zips, nested extra folders (plus Windows paths, media ignored) | ✅ | `parse.test.ts` |
| Every parser with fixtures, missing fields, empty arrays, both username shapes (`value` / `title`) | ✅ | `parse.test.ts` |
| Owner detection, message kinds, system-string exclusion, seconds vs milliseconds | ✅ | `parse.test.ts`, `stats.test.ts` |
| §6.5 computations with hand-made threads (median reply exactly 3 min, 13-hour gap ignored, starts after 6 h, streaks, busiest day, notBack/fans, …) | ✅ | `stats.test.ts` |
| Personality rule order (one case per type) | ✅ | `stats.test.ts` |
| Date range, group chat toggle and exclude-people change the numbers | ✅ | `stats.test.ts` |
| Hide names: no full name in any rendered share card (all 14 cards rendered to a string, groups on and off, plus a sanity test that names do appear when hide is off) | ✅ | `tests/unit/sharecard.test.tsx` |
| Fixture exports parse to the generator's known totals (new, split, old, folder; HTML / non-Instagram / corrupt errors) | ✅ | `parse.test.ts` |

## Automated: end-to-end (Playwright, `npm run test:e2e`) ✅

Four projects: Chromium and WebKit, each at phone 390×844 (touch) and laptop 1440×900. Timing tests (`@perf`) run afterwards, one browser at a time, with tracing off.

| Plan item | Status | Notes |
|---|---|---|
| Opening scene finishes, buttons clickable within 3.5 s | ✅ | Measured about 2.5–2.7 s |
| "Try with sample data" reaches slide 1 in < 5 s from page load | ✅ | Measured about 3.4–3.6 s |
| Upload new-layout zip, 2-part split zip, old-layout zip and unzipped folder with correct numbers | ✅ | Tiles compared against the generator's `totals.json` |
| HTML-only export shows "Pick JSON, not HTML" | ✅ | |
| Non-Instagram zip and corrupted zip show a friendly error, never a blank screen | ✅ | |
| Story: arrows, taps, pause, auto-advance, skip; all slides render | ✅ | |
| Share: PNG is 1080×1920, Space Grotesk loaded, download works on laptop, names hidden | ✅ | Laptop only (phones use `navigator.share`) |
| Dashboard: every tab, every filter, sorting, search with filters, person detail | ✅ | |
| Privacy: zero requests to other origins and no non-GET requests during a full upload-to-dashboard run | ✅ | Both browsers |
| Offline: load, go offline, upload and finish the flow | ✅ Chromium · ⏭ WebKit | See skips |
| Zero console errors and unhandled rejections | ✅ | Every e2e test tracks `pageerror` and `console.error` |
| Reduced motion jumps to the final opening frame | ✅ | |

**Skipped by design (6):**
- The WebKit unzipped-folder upload is skipped because Playwright can't set a directory on `webkitdirectory` in WebKit. It's covered in Chromium and by unit tests.
- The WebKit offline test is skipped because Playwright WebKit doesn't route offline requests through the service worker.
- Share download is skipped on the 2 phone projects, because phones use the native share sheet.

**WebKit timing note:** the WebKit `@perf` projects run at device scale factor 1. Playwright's Windows WebKit build has no GPU compositing, so at DPR 2 it spends about 2 extra seconds software-painting. Chromium at DPR 2 doesn't, and real Safari doesn't either. The functional WebKit projects still run at DPR 2.

## Performance

### Parse time (`tools/perf.ts`)

The figures are from generated exports and measured inside the worker, from start of reading to data ready.

| Export | Laptop (1×) | 4× CPU slowdown | Upload → story at 4× | JS heap after dashboard |
|---|---|---|---|---|
| 50,000 messages / 500 threads / 20k likes | **1.29–1.55 s** ✅ (< 2 s) | **1.16–1.46 s** ✅ (< 6 s) | 2.7–3.2 s | page 22 MB, worker 25 MB |
| 200,000 messages / 400 threads / 40k likes | 1.57–1.69 s | 1.76–2.14 s | 4.5–5.4 s | page 49–53 MB, worker 56–103 MB ✅ (< 400 MB, no crash) |

- **Caveat:** DevTools CPU throttling is applied to both the page and the worker target, but it barely slows the worker. Zip inflate runs partly in native `DecompressionStream`, which isn't throttled. As a conservative check, the pure-JS parse of the same 50k export in Node takes 0.65–0.85 s. Four times that is 2.6–3.4 s, still under 6 s.
- **Fix made during testing:** zip entries were read one at a time, and inflate was about 1 ms per file. `parseEntries` now keeps 8 reads in flight. That took 50k/500 threads from 3.4 s to 1.3 s.

### Animation (`tools/anim-perf.ts`, Chromium, 4× CPU slowdown)

| | Opening scene | Story slides |
|---|---|---|
| Phone 390×844 | about 46–51 fps avg, p95 frame 33–50 ms | about 55 fps avg, p95 frame 17 ms |
| Laptop 1440×900 | about 41 fps avg (was 22 before the fixes below), p95 frame 50 ms | about 55 fps avg, p95 frame 17–33 ms |

Fixes made during testing:
- The opening's rAF loop read `scrollHeight` every frame, which forced a full layout. It's now measured once.
- The counter text uses `contain: layout paint`.
- The landing side panels no longer use `backdrop-filter` over the moving mesh. That alone took the laptop from 22 to 41 fps.
- The 2.5 MB sample JSON is downloaded during the opening but parsed only after it ends.
- The heatmap uses 365 plain SVG rects with a CSS fade instead of 365 JS animations.
- The sample's search index is sent to the worker 2.5 s after the story starts.

⚠️ **Partly met:** a few long tasks over 50 ms remain at 4× slowdown. These are one-off costs on the first frame when some slides mount, measured per slide: grid 126 ms, search 82, likes 78, type 73, reel 67, reply 56 ms. The opening also has 4–5 long tasks of 50–85 ms, mostly initial script evaluation and first layout plus React mounts at phase changes. Frame rate during the running animations is fine. These numbers come from headless, software-rendered Chromium on a laptop; check on a real mid-range Android before release.

## Manual checks

| Item | Status | How |
|---|---|---|
| Every screen at 360, 375, 390, 768, 1440, 1920 px: no horizontal scroll, no overlap | ✅ (automated) | Script walked landing, all 14 slides, all 6 dashboard tabs, guide and open at each width. `scrollWidth` never exceeded `clientWidth`. Visual overlap was checked on screenshots during development. |
| `prefers-reduced-motion` on: no big motion, still readable | ✅ (automated) | The same walk with `reducedMotion: "reduce"` at every width had no errors, plus the e2e test |
| Zero console errors / unhandled rejections in the full flow | ✅ | e2e plus the width walk |
| All text English (except Hinglish), no placeholder text | ✅ | Reviewed `src/content/*` |
| Real iPhone Safari / Android Chrome, share sheet opens | ❌ **Not done**, no devices available | Needs Varun's phone before release |
| Fresh install: copy without `node_modules`, follow the README | ✅ | `npm ci` → `npm run build` → `npm test` all pass in a clean temp copy. E2E also needs `npx playwright install chromium webkit` (in the README). |

## Acceptance checklist (§14)

- [x] Opening scene plays on page load on phone and laptop sizes. Real-device smoothness is still to be confirmed.
- [x] Sample data shows the first slide in about 3.5 s.
- [x] 50k-message export parses in about 1.2–1.5 s with 4× throttling, with live counts in the vortex.
- [x] All 14 slides render with correct numbers; slides with missing data are skipped.
- [x] Emoji and Hindi display correctly (fixMetaText tests, sample data).
- [x] Share cards are 1080×1920, hide names by default and use `navigator.share` on phones (real device not checked).
- [x] Every dashboard tab and filter works; DM search returns results with context.
- [x] Zero requests to other origins; works offline (Chromium verified).
- [x] No real personal data in the repo (all generated).
- [x] Looks right at 390×844 and 1440×900 (screenshots during development).

## Known limitations

- Not tested on real phones yet.
- A few 50–130 ms long tasks on slide mount at 4× slowdown (see above).
- WebKit offline and folder-upload paths are only covered indirectly (see skips).
- Not deployed. The release steps in plan §15 wait for the go-ahead.

## Fixes on 30 November 2026 (macOS, installed Chrome)

- 57 unit tests and 43 Chromium end-to-end tests pass (1 skipped by design). WebKit/Safari, real phones and a real Instagram export were not run in this round.
- Big numbers fit the phone frame (checked at 360x640, 390x844, 1440x900, 1920x1080). Percentages are rounded. The year grid's busiest day is in the year shown.
- The newer `label_values` layout (nested Owner, vec lists, `media/` folder) is read. Likes without an owner are still counted.
