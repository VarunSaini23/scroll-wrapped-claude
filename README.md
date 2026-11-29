# Scroll Wrapped

**Your Instagram, unwrapped.** Drop in your Instagram data export and get a Spotify-Wrapped-style story, shareable cards and a full dashboard. Everything runs in your browser and nothing is uploaded.

> Live link: _not deployed yet_ · GIF and screenshots: _added at release_

## Features

- **A 3-second opening scene**: a fake feed speeds up, slams to a stop and peels open to show the headline number.
- **A 14-slide story** with tap, swipe and arrow navigation, pause and auto-advance. It covers likes, your top crush, reels, top 5 people, reply speed, who starts chats, your clock, your year grid, followers who don't follow back, ad topics, advertisers, searches and your "scroll type". Slides with missing data are skipped.
- **Share cards** at 1080×1920 PNG. Names are hidden by default, and phones get the native share sheet.
- **A dashboard** with Overview, People, Activity, Followers, Ads and Search (DM full-text search with context). Filters cover date range, group chats, excluded people, hidden names, Hinglish and themes.
- **Try with sample data**: the full experience with a realistic fake export, no upload needed.
- **Private by design**: a strict CSP, zero requests to other origins, works offline (PWA) and fonts are self-hosted with `@fontsource`. An optional on-device cache can be cleared with "Forget my data".
- Accepts a single zip, split zips (part 1 + part 2), the old and new export layouts, and an unzipped folder. HTML exports and random zips get friendly errors.

## Get your Instagram data

1. Instagram → profile → ☰ → **Accounts Center** → **Your information and permissions** → **Download your information**.
2. **Download to device** → Date range **All time** → Format **JSON** (not HTML) → Media quality **Low**.
3. Wait for Instagram's email (minutes to a couple of days), download the zip, and drop it on the site.

## How it works

The zip is read lazily with `@zip.js/zip.js` inside a Web Worker. Only `.json` entries are inflated, and media is never touched. Each file is parsed, pushed into compact arrays and dropped. Meta's broken text encoding is fixed, so emoji and Hindi display correctly. Stats are computed on the main thread from the parsed data, and the worker keeps a MiniSearch index for DM search. The UI is React 18 + Motion, and share cards are rendered with `html-to-image`.

## Run it

```powershell
npm install
npm run dev            # http://localhost:5173
npm run build          # type-check + production build into dist/
npm run preview        # serve dist/ on http://localhost:4173
```

Requires Node 20+.

## Tests

```powershell
npm test                       # Vitest unit tests (parsers, stats, filters, personality, hide-names)
npx playwright install chromium webkit   # once
npm run test:e2e               # Playwright: Chromium + WebKit, phone 390×844 + laptop 1440×900
```

`npm run test:e2e` builds and serves the app on port 4173 by itself. See [TESTING.md](TESTING.md) for results and performance numbers.

Helper scripts:

| Command | What it does |
|---|---|
| `npm run make:fake -- --messages 50000 --threads 500 --out .perf --name big` | Generate a fake export zip and its known totals |
| `npm run make:fixtures` | Rebuild `tests/fixtures` and `public/sample` |
| `npm run make:assets` | Render the icons, OG image and grain texture |
| `npx tsx tools/perf.ts .perf/big.zip` | Parse time and heap, at 1× and 4× CPU (needs `npm run preview`) |
| `npx tsx tools/anim-perf.ts` | Frame rate and long tasks for the opening and slides at 4× CPU |

All data in the repo is generated. There is no real export, name or username.

## Limitations

- Instagram only includes some data (for example, videos watched) for recent weeks. The app shows the real date range for each.
- Message counts exclude group chats by default (toggle in filters).
- Follower data is a snapshot from the export date, so "unfollowed you" means "in your export's unfollow list".
- Very large exports (several GB with media) are fine, because media is never read. The JSON alone has to fit in memory: about 50 MB of heap per 200k messages.

## Deploy (Cloudflare Workers static assets)

Link previews (WhatsApp, Instagram DMs) need the full site address. Put it in `.env.production.local` (git-ignored) first:

```
VITE_SITE_URL=https://your-domain.example
```

```powershell
npm run build
npx wrangler deploy
```

## License

MIT
