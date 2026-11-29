import JSZip from "jszip";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseEntries } from "../src/worker/parseEntries";
import type { ExportData } from "../src/lib/types";
import { makeFakeExport, makeHtmlExport, type FakeExport, type FakeOptions } from "./fakeExport";

export async function writeZips(fx: { files: Map<string, string>; binary?: Map<string, Uint8Array> }, outBase: string, split = 1): Promise<string[]> {
  const zips = Array.from({ length: split }, () => new JSZip());
  let i = 0;
  for (const [p, text] of fx.files) zips[i++ % split].file(p, text);
  for (const [p, bin] of fx.binary ?? []) zips[0].file(p, bin);
  const paths: string[] = [];
  for (let k = 0; k < split; k++) {
    const path = split === 1 ? `${outBase}.zip` : `${outBase}-part${k + 1}.zip`;
    writeFileSync(path, await zips[k].generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 6 } }));
    paths.push(path);
  }
  return paths;
}

export function writeFolder(fx: FakeExport, dir: string) {
  for (const [p, text] of fx.files) {
    const full = join(dir, p);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, text);
  }
}

export async function parseFake(fx: FakeExport): Promise<ExportData> {
  const entries = [...fx.files].map(([path, t]) => ({ path, text: async () => t }));
  return parseEntries(entries, 0);
}

function arg(name: string, def?: string) {
  const i = process.argv.indexOf("--" + name);
  if (i < 0) return def;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : "true";
}

async function main() {
  const out = arg("out", "out")!;
  mkdirSync(out, { recursive: true });
  const name = arg("name", "fake-instagram-export")!;
  if (arg("html")) {
    const p = await writeZips({ files: makeHtmlExport() }, join(out, name + "-html"));
    console.log("Wrote", p.join(", "));
    return;
  }
  const opt: FakeOptions = {
    messages: Number(arg("messages", "5000")),
    threads: Number(arg("threads", "80")),
    likes: Number(arg("likes", "8000")),
    layout: (arg("layout", "new") as "new" | "old"),
    seed: Number(arg("seed", "42")),
    story: !!arg("story"),
  };
  const fx = makeFakeExport(opt);
  const paths = await writeZips(fx, join(out, name), Number(arg("split", "1")));
  writeFileSync(join(out, name + "-totals.json"), JSON.stringify(fx.totals, null, 2));
  if (arg("folder")) writeFolder(fx, join(out, name + "-folder"));
  console.log("Wrote", paths.join(", "));
  console.log(fx.totals);
}

if (process.argv[1] && /make-fake-export/.test(process.argv[1])) main();
