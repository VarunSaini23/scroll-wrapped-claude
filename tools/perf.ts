// Measures parse time for big generated exports in Chromium, normally and with 4x CPU
// slowdown applied to BOTH the page and the parse worker (DevTools throttling is per target).
// Usage: npm run build && npm run preview   (in another terminal)
//        npx tsx tools/make-fake-export.ts --out .perf --name big50k --messages 50000 --threads 200 --likes 20000
//        npx tsx tools/perf.ts .perf/big50k.zip
import { chromium } from "playwright";
import { resolve } from "node:path";

const files = process.argv.slice(2).filter((a) => a.endsWith(".zip"));
const URL_BASE = process.env.BASE_URL ?? "http://localhost:4173";
const PORT = 9333;

async function run(zip: string, rate: number) {
  const browser = await chromium.launch({ args: [`--remote-debugging-port=${PORT}`] });
  const ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const waiting = new Map<number, (r: any) => void>();
  const send = (method: string, params: object = {}, sessionId?: string) =>
    new Promise<any>((res) => {
      waiting.set(++id, res);
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const sessions: { sid: string; type: string }[] = [];
  const throttled = new Set<string>();
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(String(ev.data));
    if (m.id && waiting.has(m.id)) {
      waiting.get(m.id)!(m.result);
      waiting.delete(m.id);
    }
    if (m.method === "Target.attachedToTarget") {
      const sid = m.params.sessionId as string;
      const type = m.params.targetInfo.type as string;
      sessions.push({ sid, type });
      if (rate > 1 && (type === "page" || type === "worker")) {
        send("Emulation.setCPUThrottlingRate", { rate }, sid);
        throttled.add(type);
      }
      send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, sid);
      send("Runtime.runIfWaitingForDebugger", {}, sid);
    }
  });
  send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
  send("Target.setDiscoverTargets", { discover: true });

  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(URL_BASE + "/open");
  const mem0 = await page.evaluate(() => (performance as any).memory?.usedJSHeapSize ?? 0);
  const t0 = Date.now();
  await page.getByTestId("file-input").setInputFiles(resolve(zip));
  await page.getByTestId("story").waitFor({ timeout: 180_000 });
  const wall = Date.now() - t0;
  await page.getByTestId("skip").click();
  const ms = Number(await page.getByTestId("parse-ms").getAttribute("data-ms"));
  // JS heap of the page and the parse worker (which keeps the DM search index), after the dashboard opens
  const heap: Record<string, number> = {};
  for (const { sid, type } of sessions.filter((x) => x.type === "page" || x.type === "worker")) {
    const r = await send("Runtime.getHeapUsage", {}, sid);
    if (r?.usedSize) heap[type] = Math.max(heap[type] ?? 0, Math.round(r.usedSize / 1e6));
  }
  ws.close();
  await browser.close();
  return { zip: zip.split(/[\\/]/).pop(), cpu: rate + "x", throttled: [...throttled].join("+") || "none", parseMs: ms, toStoryMs: wall, heapMB: heap };
}

for (const zip of files) for (const rate of [1, 4]) console.log(JSON.stringify(await run(zip, rate)));
