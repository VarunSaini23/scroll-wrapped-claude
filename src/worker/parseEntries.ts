import type { ExportData, Progress } from "../lib/types";
import { matchPath } from "./matchers";
import { ExportBuilder } from "./parsers/build";
import type { Entry } from "./readZip";

export class ParseError extends Error {
  constructor(public code: "html" | "notInstagram" | "corrupt", msg: string) {
    super(msg);
  }
}

/** Parse a list of JSON entries into ExportData. Pure: used by the worker, tests and tools. */
export async function parseEntries(
  entries: Entry[],
  htmlCount: number,
  onProgress?: (p: Progress) => void,
): Promise<ExportData> {
  const matched = entries
    .map((e) => ({ e, m: matchPath(e.path) }))
    .filter((x): x is { e: Entry; m: NonNullable<ReturnType<typeof matchPath>> } => !!x.m);
  if (!matched.length) {
    if (htmlCount > 0) throw new ParseError("html", "This looks like an HTML export.");
    throw new ParseError("notInstagram", "No Instagram data found in this file.");
  }
  // messages last so the "people" count feels right, follows first
  const order = (k: string) => (k === "message" ? 2 : k.startsWith("follow") ? 0 : 1);
  matched.sort((a, b) => order(a.m.kind) - order(b.m.kind));

  const b = new ExportBuilder();
  let last = 0;
  let phase: Progress["phase"] = "reading";
  const report = (done: number, force = false) => {
    const now = Date.now();
    if (!onProgress || (!force && now - last < 100)) return;
    last = now;
    onProgress({
      phase,
      filesDone: done,
      filesTotal: matched.length,
      messagesSoFar: b.messageCount,
      likesSoFar: b.likes.length,
      peopleSoFar: b.peopleCount,
    });
  };
  report(0, true);
  // Keep a few reads in flight so inflating overlaps with parsing; files are still consumed in order.
  const AHEAD = 8;
  const pending: Promise<string>[] = [];
  const start = (k: number) => {
    if (k < matched.length) pending[k] = matched[k].e.text();
    pending[k]?.catch(() => {});
  };
  for (let k = 0; k < AHEAD; k++) start(k);
  let i = 0;
  for (const { m } of matched) {
    phase = m.kind === "message" ? "messages" : m.kind.startsWith("liked") ? "likes" : m.kind.startsWith("follow") ? "follows" : phase;
    const textP = pending[i];
    delete pending[i];
    start(i + AHEAD);
    let json: unknown;
    try {
      json = JSON.parse(await textP);
    } catch {
      i++;
      continue; // a broken file shouldn't kill the whole run
    }
    b.add(m.kind, json, m.threadId);
    json = undefined;
    i++;
    report(i);
  }
  phase = "finishing";
  report(i, true);
  return b.finish();
}
