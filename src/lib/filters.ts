import type { ExportData, Thread } from "./types";

export interface Filters {
  /** inclusive ms bounds; undefined = open */
  from?: number;
  to?: number;
  rangeLabel: string; // "all" | "12m" | "2024" | "custom"
  hideNames: boolean;
  includeGroups: boolean;
  excluded: string[]; // thread ids
  lang: "en" | "hi";
  theme: ThemeName;
}

export type ThemeName = "sunset" | "electric" | "midnight" | "mono";

export const DEFAULT_FILTERS: Filters = {
  rangeLabel: "all",
  hideNames: false,
  includeGroups: false,
  excluded: [],
  lang: "en",
  theme: "sunset",
};

export function rangeFor(label: string, data: ExportData, custom?: { from?: number; to?: number }): { from?: number; to?: number } {
  if (label === "all") return {};
  if (label === "12m") return { from: data.range.last - 365 * 86400000, to: undefined };
  if (/^\d{4}$/.test(label)) {
    const y = Number(label);
    return { from: new Date(y, 0, 1).getTime(), to: new Date(y + 1, 0, 1).getTime() - 1 };
  }
  return custom ?? {};
}

export function yearsIn(data: ExportData): number[] {
  const a = new Date(data.range.first).getFullYear();
  const b = new Date(data.range.last).getFullYear();
  const out: number[] = [];
  for (let y = a; y <= b; y++) out.push(y);
  return out;
}

/**
 * Apply date range, group-chat and exclude filters. Snapshot data (followers,
 * advertisers, topics) is not date-filtered: it describes the account at export time.
 */
export function applyFilters(data: ExportData, f: Pick<Filters, "from" | "to" | "includeGroups" | "excluded">): ExportData {
  const inR = (ts: number) => (f.from === undefined || ts >= f.from) && (f.to === undefined || ts <= f.to);
  const ranged = f.from !== undefined || f.to !== undefined;
  const ex = new Set(f.excluded);
  const threads: Thread[] = [];
  for (const t of data.threads) {
    if (ex.has(t.id)) continue;
    if (t.isGroup && !f.includeGroups) continue;
    if (!ranged) {
      threads.push(t);
      continue;
    }
    const messages = t.messages.filter((m) => inR(m.ts));
    if (messages.length) threads.push({ ...t, messages });
  }
  if (!ranged) return { ...data, threads };
  const fl = <T extends { ts: number }>(l: T[]) => l.filter((x) => inR(x.ts));
  return {
    ...data,
    threads,
    likes: fl(data.likes),
    comments: fl(data.comments),
    saved: fl(data.saved),
    searches: fl(data.searches),
    own: { posts: data.own.posts.filter(inR), reels: data.own.reels.filter(inR), stories: data.own.stories.filter(inR) },
  };
}
