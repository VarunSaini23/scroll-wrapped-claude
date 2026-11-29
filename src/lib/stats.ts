import { localDateKey, monthKey } from "./format";
import type { ExportData, Msg, Thread } from "./types";

const H12 = 12 * 3600000;
const H6 = 6 * 3600000;
const DAY = 86400000;

export function median(xs: number[]): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function likesPerDay(likes: { ts: number }[]): number {
  if (!likes.length) return 0;
  let a = Infinity;
  let b = -Infinity;
  for (const l of likes) {
    if (l.ts < a) a = l.ts;
    if (l.ts > b) b = l.ts;
  }
  const days = Math.max(1, (b - a) / DAY);
  return likes.length / days;
}

const counted = (m: Msg) => m.kind !== "like" && m.kind !== "other";

/** Reply gaps in one thread. Gaps over 12 h are new conversations, not replies. */
export function replyTimes(t: Thread): { mine: number[]; theirs: number[] } {
  const mine: number[] = [];
  const theirs: number[] = [];
  let prev: Msg | undefined;
  for (const m of t.messages) {
    if (!counted(m)) continue;
    if (prev && prev.fromOwner !== m.fromOwner) {
      const gap = m.ts - prev.ts;
      if (gap >= 0 && gap <= H12) (m.fromOwner ? mine : theirs).push(gap);
    }
    prev = m;
  }
  return { mine, theirs };
}

/** Conversations start after a > 6 h silence. Returns counts of starts by you and by them. */
export function conversationStarts(t: Thread): { mine: number; theirs: number } {
  let mine = 0;
  let theirs = 0;
  let prevTs = -Infinity;
  for (const m of t.messages) {
    if (!counted(m)) continue;
    if (m.ts - prevTs > H6) m.fromOwner ? mine++ : theirs++;
    prevTs = m.ts;
  }
  return { mine, theirs };
}

export interface PersonStats {
  threadId: string;
  name: string;
  isGroup: boolean;
  total: number;
  mine: number;
  theirs: number;
  reelsSent: number;
  reelsReceived: number;
  yourMedian: number;
  theirMedian: number;
  yourReplies: number;
  theirReplies: number;
  startsMine: number;
  startsTheirs: number;
  first: number;
  last: number;
}

export function personStats(t: Thread): PersonStats {
  let mine = 0;
  let theirs = 0;
  let reelsSent = 0;
  let reelsReceived = 0;
  for (const m of t.messages) {
    if (!counted(m)) continue;
    m.fromOwner ? mine++ : theirs++;
    if (m.kind === "reel") m.fromOwner ? reelsSent++ : reelsReceived++;
  }
  const r = replyTimes(t);
  const s = conversationStarts(t);
  return {
    threadId: t.id,
    name: t.isGroup ? t.title : t.participants[0] ?? t.title,
    isGroup: t.isGroup,
    total: mine + theirs,
    mine,
    theirs,
    reelsSent,
    reelsReceived,
    yourMedian: median(r.mine),
    theirMedian: median(r.theirs),
    yourReplies: r.mine.length,
    theirReplies: r.theirs.length,
    startsMine: s.mine,
    startsTheirs: s.theirs,
    first: t.messages[0]?.ts ?? 0,
    last: t.messages[t.messages.length - 1]?.ts ?? 0,
  };
}

export function topCounts<T>(items: T[], key: (x: T) => string | undefined, n = 20): { key: string; count: number }[] {
  const m = new Map<string, number>();
  for (const x of items) {
    const k = key(x);
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count || a.key.localeCompare(b.key)).slice(0, n);
}

/** Timestamps of "your actions": likes, comments, messages you sent, searches. */
export function actionTimes(d: ExportData): number[] {
  const out: number[] = [];
  for (const l of d.likes) out.push(l.ts);
  for (const c of d.comments) out.push(c.ts);
  for (const s of d.searches) out.push(s.ts);
  for (const t of d.threads) for (const m of t.messages) if (m.fromOwner && counted(m)) out.push(m.ts);
  return out;
}

export function hourly(times: number[]): number[] {
  const h = new Array(24).fill(0);
  for (const t of times) h[new Date(t).getHours()]++;
  return h;
}

export function nightPct(hours: number[]): number {
  const total = hours.reduce((a, b) => a + b, 0);
  if (!total) return 0;
  return (100 * (hours[0] + hours[1] + hours[2] + hours[3])) / total;
}

export function daily(times: number[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of times) {
    const k = localDateKey(t);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

export function busiestDay(days: Map<string, number>): { date: string; count: number } | undefined {
  let best: { date: string; count: number } | undefined;
  for (const [date, count] of days) if (!best || count > best.count || (count === best.count && date < best.date)) best = { date, count };
  return best;
}

export function followGaps(d: ExportData): { notBack: string[]; fans: string[] } {
  const fol = new Set(d.followers.map((f) => f.user.toLowerCase()));
  const fing = new Set(d.following.map((f) => f.user.toLowerCase()));
  return {
    notBack: d.following.map((f) => f.user).filter((u) => !fol.has(u.toLowerCase())),
    fans: d.followers.map((f) => f.user).filter((u) => !fing.has(u.toLowerCase())),
  };
}

export function monthly(times: number[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of times) {
    const k = monthKey(t);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

export interface Stats {
  people: PersonStats[]; // sorted by total desc (1:1 unless groups included)
  messagesTotal: number;
  messagesSent: number;
  reelsSent: number;
  likes: number;
  likesPerDay: number;
  topLiked: { key: string; count: number }[];
  topCommented: { key: string; count: number }[];
  topSaved: { key: string; count: number }[];
  topReel?: { name: string; count: number; back: number; threadId: string };
  replyPerson?: PersonStats;
  overallYourMedian: number;
  startPct: number;
  hours: number[];
  peakHour: number;
  nightPct: number;
  days: Map<string, number>;
  busiest?: { date: string; count: number };
  heatYear: number;
  /** Busiest day inside heatYear, so the year grid and its caption agree. */
  busiestInYear?: { date: string; count: number };
  notBack: string[];
  fans: string[];
  topSearch?: { key: string; count: number };
  searchCount: number;
  accountAgeYears: number;
  joinYear: number;
}

export function computeStats(d: ExportData, now = Date.now()): Stats {
  const people = d.threads.map(personStats).sort((a, b) => b.total - a.total);
  const oneToOne = people.filter((p) => !p.isGroup);
  let messagesTotal = 0;
  let messagesSent = 0;
  let reelsSent = 0;
  for (const p of people) {
    messagesTotal += p.total;
    messagesSent += p.mine;
    reelsSent += p.reelsSent;
  }
  const reelSorted = [...oneToOne].sort((a, b) => b.reelsSent - a.reelsSent);
  const topReel = reelSorted[0]?.reelsSent ? { name: reelSorted[0].name, count: reelSorted[0].reelsSent, back: reelSorted[0].reelsReceived, threadId: reelSorted[0].threadId } : undefined;
  const replyPerson = oneToOne.find((p) => p.yourReplies >= 10 && p.theirReplies >= 10);
  const allMine: number[] = [];
  let sm = 0;
  let st = 0;
  for (const t of d.threads) {
    if (t.isGroup) continue;
    allMine.push(...replyTimes(t).mine);
    const s = conversationStarts(t);
    sm += s.mine;
    st += s.theirs;
  }
  const times = actionTimes(d);
  const hours = hourly(times);
  const peakHour = hours.indexOf(Math.max(...hours));
  const days = daily(times);
  const busiest = busiestDay(days);
  // heatmap year = year with most actions
  const perYear = new Map<number, number>();
  for (const [k, c] of days) perYear.set(Number(k.slice(0, 4)), (perYear.get(Number(k.slice(0, 4))) ?? 0) + c);
  const heatYear = [...perYear].sort((a, b) => b[1] - a[1])[0]?.[0] ?? new Date(d.range.last).getFullYear();
  const busiestInYear = busiestDay(new Map([...days].filter(([k]) => Number(k.slice(0, 4)) === heatYear)));
  const searchesFiltered = d.searches;
  const topSearch = topCounts(searchesFiltered, (s) => s.value, 1)[0];
  const created = d.accountCreated ?? d.range.first;
  const gaps = followGaps(d);
  return {
    people,
    messagesTotal,
    messagesSent,
    reelsSent,
    likes: d.likes.length,
    likesPerDay: likesPerDay(d.likes),
    topLiked: topCounts(d.likes, (l) => l.user, 100),
    topCommented: topCounts(d.comments, (c) => c.owner, 100),
    topSaved: topCounts(d.saved, (s) => s.user, 100),
    topReel,
    replyPerson,
    overallYourMedian: median(allMine),
    startPct: sm + st ? (100 * sm) / (sm + st) : 50,
    hours,
    peakHour: peakHour < 0 ? 0 : peakHour,
    nightPct: nightPct(hours),
    days,
    busiest,
    heatYear,
    busiestInYear,
    notBack: gaps.notBack,
    fans: gaps.fans,
    topSearch,
    searchCount: d.searches.length,
    accountAgeYears: Math.max(0, Math.floor((now - created) / (365.25 * DAY))),
    joinYear: new Date(created).getFullYear(),
  };
}

/** Longest run of consecutive local days with at least one message. */
export function longestStreak(t: Thread): number {
  const days = [...new Set(t.messages.map((m) => localDateKey(m.ts)))].sort();
  let best = 0;
  let run = 0;
  let prev = 0;
  for (const k of days) {
    const [y, mo, da] = k.split("-").map(Number);
    const cur = Date.UTC(y, mo - 1, da) / DAY;
    run = cur - prev === 1 ? run + 1 : 1;
    prev = cur;
    if (run > best) best = run;
  }
  return best;
}
