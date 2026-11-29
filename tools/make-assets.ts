// Generates public/grain.png, public/og-image.png and PWA icons with headless Chromium.
// Run: npm run make:assets
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const pub = resolve(import.meta.dirname, "../public");
const favicon = readFileSync(resolve(pub, "favicon.svg"), "utf8");

const browser = await chromium.launch();
const page = await browser.newPage();

// Grain: 256x256 transparent noise tile.
await page.setContent("<canvas id=c width=256 height=256></canvas>");
const grain = await page.evaluate(() => {
  const c = document.getElementById("c") as HTMLCanvasElement;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(256, 256);
  let s = 1234567;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const v = s % 256;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 22;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL("image/png").split(",")[1];
});
writeFileSync(resolve(pub, "grain.png"), Buffer.from(grain, "base64"));

for (const size of [192, 512]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:#0A0A12}svg{width:${size}px;height:${size}px;display:block}</style>${favicon}`);
  writeFileSync(resolve(pub, `icon-${size}.png`), await page.screenshot({ omitBackground: false }));
}

await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(`<style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:system-ui,sans-serif;color:#fff;
  background:radial-gradient(60% 80% at 15% 20%,#FF3D8B 0,transparent 60%),radial-gradient(60% 80% at 85% 30%,#7C4DFF 0,transparent 60%),radial-gradient(60% 80% at 50% 100%,#FF9F43 0,transparent 60%),#0A0A12}
  .w{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 90px}
  .k{font-size:28px;opacity:.85;letter-spacing:.08em;text-transform:uppercase}
  .n{font-size:150px;font-weight:800;line-height:1;margin:16px 0;letter-spacing:-.04em}
  .t{font-size:48px;font-weight:700}
  .s{font-size:28px;opacity:.85;margin-top:18px}
  svg{position:absolute;right:90px;top:60px;width:120px;height:120px}
</style>${favicon}<div class=w><div class=k>Scroll Wrapped</div><div class=n>31,992</div><div class=t>Your Instagram, unwrapped.</div><div class=s>Runs 100% in your browser. Your data never leaves your device.</div></div>`);
writeFileSync(resolve(pub, "og-image.png"), await page.screenshot());

await browser.close();
console.log("assets written to", pub);
