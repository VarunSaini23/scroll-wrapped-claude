/** Regenerates tests/fixtures and public/sample/sample-export.json from fake data. */
import JSZip from "jszip";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeFakeExport, makeHtmlExport } from "./fakeExport";
import { parseFake, writeFolder, writeZips } from "./make-fake-export";

const FX = "tests/fixtures";

async function main() {
  rmSync(FX, { recursive: true, force: true });
  mkdirSync(FX, { recursive: true });
  const small = { messages: 1500, threads: 20, likes: 1500, seed: 7 };
  const neu = makeFakeExport({ ...small, layout: "new" });
  const old = makeFakeExport({ ...small, layout: "old", seed: 8 });
  await writeZips(neu, join(FX, "new-layout"));
  await writeZips(neu, join(FX, "split"), 2);
  await writeZips(old, join(FX, "old-layout"));
  writeFolder(neu, join(FX, "unzipped-folder"));
  await writeZips({ files: makeHtmlExport() }, join(FX, "html-only"));
  const rand = new JSZip();
  rand.file("holiday/notes.txt", "packing list");
  rand.file("data/numbers.json", JSON.stringify({ a: 1 }));
  writeFileSync(join(FX, "not-instagram.zip"), await rand.generateAsync({ type: "nodebuffer" }));
  writeFileSync(join(FX, "corrupted.zip"), Buffer.from("PK\u0003\u0004 this is not really a zip file at all".repeat(20)));
  writeFileSync(join(FX, "totals.json"), JSON.stringify({ new: neu.totals, old: old.totals }, null, 2));

  // the demo sample: tells a good story
  const sample = makeFakeExport({ messages: 14000, threads: 90, likes: 23418, layout: "new", seed: 2026, story: true });
  const data = await parseFake(sample);
  // keep the demo file small: links aren't shown anywhere in the demo
  for (const t of data.threads) for (const m of t.messages) delete m.link;
  mkdirSync("public/sample", { recursive: true });
  writeFileSync("public/sample/sample-export.json", JSON.stringify(data));
  writeFileSync(join(FX, "sample-totals.json"), JSON.stringify(sample.totals, null, 2));
  console.log("fixtures written; sample totals:", sample.totals);
}

main();
