/// <reference lib="webworker" />
import type { ExportData } from "../lib/types";
import { ParseError, parseEntries } from "./parseEntries";
import { collectEntries, ZipError, type InputItem } from "./readZip";
import { DmIndex, type SearchQuery } from "./searchIndex";

export type WorkerIn =
  | { type: "parse"; items: InputItem[] }
  | { type: "index"; data: ExportData }
  | { type: "search"; id: number; query: SearchQuery };

export type WorkerOut =
  | { type: "progress"; progress: import("../lib/types").Progress }
  | { type: "done"; data: ExportData; ms: number }
  | { type: "error"; code: "html" | "notInstagram" | "corrupt" | "unknown"; message: string }
  | { type: "indexed" }
  | { type: "searchResult"; id: number; result: ReturnType<DmIndex["search"]> };

let index: DmIndex | null = null;
const post = (m: WorkerOut) => (self as unknown as Worker).postMessage(m);

self.onmessage = async (ev: MessageEvent<WorkerIn>) => {
  const msg = ev.data;
  if (msg.type === "parse") {
    const t0 = performance.now();
    try {
      post({ type: "progress", progress: { phase: "opening", filesDone: 0, filesTotal: 0, messagesSoFar: 0, likesSoFar: 0, peopleSoFar: 0 } });
      const col = await collectEntries(msg.items);
      const data = await parseEntries(col.entries, col.htmlCount, (progress) => post({ type: "progress", progress }));
      for (const r of col.readers) await r.close().catch(() => {});
      post({ type: "done", data, ms: performance.now() - t0 });
      index = new DmIndex(data);
      post({ type: "indexed" });
    } catch (e) {
      if (e instanceof ParseError) post({ type: "error", code: e.code, message: e.message });
      else if (e instanceof ZipError) post({ type: "error", code: "corrupt", message: e.message });
      else post({ type: "error", code: "unknown", message: "Something went wrong while reading the file." });
    }
  } else if (msg.type === "index") {
    index = new DmIndex(msg.data);
    post({ type: "indexed" });
  } else if (msg.type === "search") {
    post({ type: "searchResult", id: msg.id, result: index ? index.search(msg.query) : { hits: [], total: 0 } });
  }
};
