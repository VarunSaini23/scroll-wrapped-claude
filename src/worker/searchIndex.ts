import MiniSearch from "minisearch";
import type { ExportData, MsgKind } from "../lib/types";

export interface SearchQuery {
  q: string;
  threadId?: string;
  from?: number;
  to?: number;
  kind?: "all" | "text" | "link" | "reel";
}

export interface SearchHit {
  threadId: string;
  threadTitle: string;
  index: number;
  ts: number;
  sender: string;
  fromOwner: boolean;
  text: string;
  kind: MsgKind;
  context: { before: { sender: string; text: string; ts: number }[]; after: { sender: string; text: string; ts: number }[] };
}

export class DmIndex {
  private ms: MiniSearch;
  constructor(private data: ExportData) {
    this.ms = new MiniSearch({ fields: ["text"], storeFields: [], idField: "id" });
    const docs: { id: number; text: string }[] = [];
    data.threads.forEach((t, ti) =>
      t.messages.forEach((m, mi) => {
        if (m.text) docs.push({ id: ti * 1_000_000 + mi, text: m.text });
      }),
    );
    this.ms.addAll(docs);
  }

  search(q: SearchQuery, limit = 200): { hits: SearchHit[]; total: number } {
    if (!q.q.trim()) return { hits: [], total: 0 };
    const res = this.ms.search(q.q, { prefix: true, fuzzy: 0.2, combineWith: "AND" });
    const hits: SearchHit[] = [];
    let total = 0;
    const brief = (m: { sender: string; text?: string; kind: MsgKind; ts: number }) => ({
      sender: m.sender,
      text: m.text ?? `[${m.kind}]`,
      ts: m.ts,
    });
    for (const r of res) {
      const ti = Math.floor(Number(r.id) / 1_000_000);
      const mi = Number(r.id) % 1_000_000;
      const t = this.data.threads[ti];
      const m = t?.messages[mi];
      if (!m) continue;
      if (q.threadId && t.id !== q.threadId) continue;
      if (q.from && m.ts < q.from) continue;
      if (q.to && m.ts > q.to) continue;
      if (q.kind === "text" && m.kind !== "text") continue;
      if (q.kind === "link" && !["link", "post"].includes(m.kind)) continue;
      if (q.kind === "reel" && m.kind !== "reel") continue;
      total++;
      if (hits.length >= limit) continue;
      hits.push({
        threadId: t.id,
        threadTitle: t.title,
        index: mi,
        ts: m.ts,
        sender: m.sender,
        fromOwner: m.fromOwner,
        text: m.text ?? "",
        kind: m.kind,
        context: {
          before: t.messages.slice(Math.max(0, mi - 2), mi).map(brief),
          after: t.messages.slice(mi + 1, mi + 3).map(brief),
        },
      });
    }
    return { hits, total };
  }
}
