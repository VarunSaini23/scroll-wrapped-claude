import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { fmtDate, fmtDuration, fmtMonth, fmtNum, monthKey } from "../../lib/format";
import { busiestDay, longestStreak, type PersonStats } from "../../lib/stats";
import type { DataGroup, Ts } from "../../lib/types";
import { MissingCard, WhatWeFound } from "../../routes/Dashboard";
import { useApp } from "../../state/store";
import { workerClient } from "../../state/workerClient";
import type { SearchHit, SearchQuery } from "../../worker/searchIndex";
import { Bars, Heatmap, RadialClock, Sparkline } from "../charts/charts";
import { Avatar, Chip, CountUp, Name, Skeleton } from "../ui/ui";

function monthSeries(times: Ts[], keys: string[]): number[] {
  const m = new Map<string, number>();
  for (const t of times) {
    const k = monthKey(t);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return keys.map((k) => m.get(k) ?? 0);
}

function monthKeys(first: Ts, last: Ts): string[] {
  const out: string[] = [];
  if (!isFinite(first) || !isFinite(last) || last < first) return out;
  const d = new Date(new Date(first).getFullYear(), new Date(first).getMonth(), 1);
  const end = new Date(last);
  while (d <= end && out.length < 240) {
    out.push(monthKey(d.getTime()));
    d.setMonth(d.getMonth() + 1);
  }
  return out;
}

function useMissing(): (g: DataGroup) => boolean {
  const { data } = useApp();
  return (g) => !!data?.missing.includes(g);
}

/* ---------------- Overview ---------------- */
export function OverviewTab() {
  const { view, stats, data } = useApp();
  const missing = useMissing();
  const [year, setYear] = useState<number | null>(null);
  if (!view || !stats || !data) return null;
  const allTimes = [
    ...view.threads.flatMap((t) => t.messages.map((m) => m.ts)),
    ...view.likes.map((l) => l.ts),
  ];
  const first = allTimes.length ? Math.min(...allTimes.slice(0, 50000)) : view.range.first;
  const keys = monthKeys(Math.min(first, view.range.first), view.range.last);
  const msgTimes = view.threads.flatMap((t) => t.messages.map((m) => m.ts));
  const tiles: { l: string; v: number; series?: number[]; suffix?: string; g?: DataGroup }[] = [
    { l: "Messages", v: stats.messagesTotal, series: monthSeries(msgTimes, keys), g: "messages" },
    { l: "Likes", v: stats.likes, series: monthSeries(view.likes.map((x) => x.ts), keys), g: "likes" },
    { l: "Comments", v: view.comments.length, series: monthSeries(view.comments.map((x) => x.ts), keys), g: "comments" },
    { l: "Saved", v: view.saved.length, series: monthSeries(view.saved.map((x) => x.ts), keys), g: "saved" },
    { l: "Followers", v: view.followers.length, series: monthSeries(view.followers.map((x) => x.ts), keys), g: "followers" },
    { l: "Following", v: view.following.length, series: monthSeries(view.following.map((x) => x.ts), keys), g: "following" },
    { l: "Advertisers", v: view.advertisers.length, g: "advertisers" },
    { l: "Years on Instagram", v: stats.accountAgeYears },
  ];
  const yearsWithData = Array.from(new Set(Array.from(stats.days.keys()).map((k) => Number(k.slice(0, 4))))).sort();
  const hy = year ?? stats.heatYear;
  const hyBusiest = busiestDay(new Map(Array.from(stats.days).filter(([k]) => Number(k.slice(0, 4)) === hy)));
  return (
    <div className="grid">
      <div className="span-12 tiles">
        {tiles.map((t) => (
          <div className="panel tile" key={t.l} data-testid={"tile-" + t.l.toLowerCase().replace(/\s+/g, "-")} data-value={t.g && missing(t.g) ? "" : t.v}>
            <div className="l">{t.l}</div>
            <div className="v">{t.g && missing(t.g) ? "–" : <CountUp to={t.v} />}</div>
            {t.series && <Sparkline values={t.series} color="var(--magenta)" />}
          </div>
        ))}
      </div>
      <div className="panel card-pad span-4" style={{ display: "grid", placeItems: "center" }}>
        <h3 style={{ justifySelf: "start" }}>Your clock</h3>
        <RadialClock hours={stats.hours} size={240} color="#FF9F43" />
      </div>
      <div className="panel card-pad span-8">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <h3>Your year in a grid</h3>
          <div className="chips">
            {yearsWithData.slice(-5).map((y) => (
              <Chip key={y} on={y === hy} onClick={() => setYear(y)}>
                {y}
              </Chip>
            ))}
          </div>
        </div>
        <Heatmap days={stats.days} year={hy} busiest={hyBusiest?.date} color="#FF3D8B" cell={11} />
        {hyBusiest && (
          <p className="muted" style={{ margin: "8px 0 0", fontSize: 14 }}>
            Busiest day: <b>{fmtDate(new Date(hyBusiest.date + "T12:00").getTime())}</b>, {fmtNum(hyBusiest.count)} actions.
          </p>
        )}
      </div>
      <div className="panel card-pad span-12">
        <h3>What we found</h3>
        <WhatWeFound />
      </div>
    </div>
  );
}

/* ---------------- People ---------------- */
type SortKey = "name" | "total" | "mine" | "theirs" | "reelsSent" | "reelsReceived" | "yourMedian" | "theirMedian" | "starts" | "first" | "last";
const COLS: { k: SortKey; l: string }[] = [
  { k: "name", l: "Person" },
  { k: "total", l: "Messages" },
  { k: "mine", l: "You" },
  { k: "theirs", l: "Them" },
  { k: "reelsSent", l: "Reels sent" },
  { k: "reelsReceived", l: "Reels got" },
  { k: "yourMedian", l: "Your reply" },
  { k: "theirMedian", l: "Their reply" },
  { k: "starts", l: "Starts more" },
  { k: "first", l: "First" },
  { k: "last", l: "Last" },
];
function sortVal(p: PersonStats, k: SortKey): number | string {
  if (k === "name") return p.name.toLowerCase();
  if (k === "starts") return p.startsMine - p.startsTheirs;
  const v = p[k] as number;
  return isFinite(v) ? v : Number.MAX_SAFE_INTEGER;
}

export function PeopleTab() {
  const { stats, filters, name } = useApp();
  const missing = useMissing();
  const [sort, setSort] = useState<{ k: SortKey; asc: boolean }>({ k: "total", asc: false });
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<PersonStats | null>(null);
  const rows = useMemo(() => {
    if (!stats) return [];
    const list = stats.people.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()));
    return [...list].sort((a, b) => {
      const x = sortVal(a, sort.k);
      const y = sortVal(b, sort.k);
      const c = x < y ? -1 : x > y ? 1 : 0;
      return sort.asc ? c : -c;
    });
  }, [stats, q, sort]);
  if (missing("messages")) return <MissingCard group="messages" />;
  if (!stats) return null;
  return (
    <div className="panel card-pad">
      <input className="input" placeholder="Search by name…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" style={{ marginBottom: 12 }} />
      <div className="table-wrap">
        <table className="people" data-testid="people-table">
          <thead>
            <tr>
              {COLS.map((c) => (
                <th key={c.k} onClick={() => setSort((s) => ({ k: c.k, asc: s.k === c.k ? !s.asc : c.k === "name" }))} aria-sort={sort.k === c.k ? (sort.asc ? "ascending" : "descending") : "none"} data-testid={"sort-" + c.k}>
                  {c.l} {sort.k === c.k ? (sort.asc ? "↑" : "↓") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <motion.tr layout="position" transition={{ duration: 0.25 }} key={p.threadId} className="click" onClick={() => setOpen(p)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setOpen(p)}>
                <td>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <Avatar name={p.name} size={28} hide={filters.hideNames} />
                    <Name n={p.name} />
                    {p.isGroup && <span className="muted"> (group)</span>}
                  </span>
                </td>
                <td>{fmtNum(p.total)}</td>
                <td>{fmtNum(p.mine)}</td>
                <td>{fmtNum(p.theirs)}</td>
                <td>{fmtNum(p.reelsSent)}</td>
                <td>{fmtNum(p.reelsReceived)}</td>
                <td>{fmtDuration(p.yourMedian)}</td>
                <td>{fmtDuration(p.theirMedian)}</td>
                <td>{p.startsMine === p.startsTheirs ? "Even" : p.startsMine > p.startsTheirs ? "You" : "Them"}</td>
                <td>{fmtDate(p.first)}</td>
                <td>{fmtDate(p.last)}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="muted">No one matches.</p>}
      {open && <PersonDetail p={open} onClose={() => setOpen(null)} nm={name} />}
    </div>
  );
}

function PersonDetail({ p, onClose, nm }: { p: PersonStats; onClose: () => void; nm: (s: string) => string }) {
  const { view } = useApp();
  const [showFirst, setShowFirst] = useState(false);
  const t = view?.threads.find((x) => x.id === p.threadId);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  if (!t) return null;
  const keys = monthKeys(p.first, p.last);
  const mine = monthSeries(t.messages.filter((m) => m.fromOwner).map((m) => m.ts), keys);
  const theirs = monthSeries(t.messages.filter((m) => !m.fromOwner).map((m) => m.ts), keys);
  const hours = Array(24).fill(0);
  for (const m of t.messages) hours[new Date(m.ts).getHours()]++;
  const firstMsg = t.messages.find((m) => m.text);
  return (
    <div className="detail" onClick={onClose} data-testid="person-detail">
      <motion.div className="inner" onClick={(e) => e.stopPropagation()} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.22 }} role="dialog" aria-label={"Details for " + nm(p.name)}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontSize: 24 }}>
            <Name n={p.name} />
          </h2>
          <button className="btn small ghost" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="tiles" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
          <div className="panel tile">
            <div className="l">Messages</div>
            <div className="v">{fmtNum(p.total)}</div>
          </div>
          <div className="panel tile">
            <div className="l">Longest streak</div>
            <div className="v">{longestStreak(t)}d</div>
          </div>
          <div className="panel tile">
            <div className="l">Reels sent</div>
            <div className="v">{fmtNum(p.reelsSent)}</div>
          </div>
        </div>
        <div>
          <h3 style={{ fontSize: 16, marginBottom: 8 }}>Messages per month</h3>
          <Bars series={[mine, theirs]} labels={keys.map(fmtMonth)} colors={["#FF3D8B", "#7C4DFF"]} />
          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
            <span style={{ color: "#FF3D8B" }}>■</span> You <span style={{ color: "#7C4DFF", marginLeft: 8 }}>■</span> Them
          </div>
        </div>
        <div>
          <h3 style={{ fontSize: 16, marginBottom: 8 }}>Hour of day</h3>
          <Bars series={[hours]} labels={["12 AM", "12 PM", "11 PM"]} colors={["#FF9F43"]} h={110} />
        </div>
        <div className="panel card-pad">
          {showFirst ? (
            firstMsg ? (
              <>
                <div className="muted" style={{ fontSize: 12 }}>
                  {fmtDate(firstMsg.ts)} · {firstMsg.fromOwner ? "You" : nm(firstMsg.sender)}
                </div>
                <p style={{ margin: "6px 0 0" }}>{firstMsg.text}</p>
              </>
            ) : (
              <p className="muted">No text message found.</p>
            )
          ) : (
            <button className="btn small" onClick={() => setShowFirst(true)} data-testid="show-first">
              Show first message
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

/* ---------------- Activity ---------------- */
function TopList({ title, rows, at = true }: { title: string; rows: { key: string; count: number }[]; at?: boolean }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 20);
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="panel card-pad span-4">
      <h3>{title}</h3>
      <div className="dbar">
        {shown.map((r, i) => (
          <div className="row" key={r.key}>
            <span className="n">
              <Name n={r.key} at={at} />
            </span>
            <b className="num">{fmtNum(r.count)}</b>
            <div className="bar">
              <motion.i style={{ width: `${(r.count / max) * 100}%` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: Math.min(i, 20) * 0.03, duration: 0.5 }} />
            </div>
          </div>
        ))}
      </div>
      {rows.length > 20 && (
        <button className="btn small ghost" style={{ marginTop: 10 }} onClick={() => setAll((a) => !a)}>
          {all ? "Show less" : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  );
}

export function ActivityTab() {
  const { view, stats } = useApp();
  const missing = useMissing();
  if (!view || !stats) return null;
  if (missing("likes") && missing("comments") && missing("saved")) return <MissingCard group="likes" />;
  const times = [...view.likes, ...view.saved].map((x) => x.ts).concat(view.comments.map((c) => c.ts));
  const keys = times.length ? monthKeys(Math.min(...times), Math.max(...times)) : [];
  const count = (arr: { [k: string]: unknown }[], key: string) => {
    const m = new Map<string, number>();
    for (const x of arr) {
      const v = x[key] as string | undefined;
      if (v) m.set(v, (m.get(v) ?? 0) + 1);
    }
    return Array.from(m, ([k, c]) => ({ key: k, count: c })).sort((a, b) => b.count - a.count);
  };
  const ownYears = new Map<number, [number, number, number]>();
  const add = (ts: number, i: 0 | 1 | 2) => {
    const y = new Date(ts).getFullYear();
    const row = ownYears.get(y) ?? [0, 0, 0];
    row[i]++;
    ownYears.set(y, row);
  };
  view.own.posts.forEach((t) => add(t, 0));
  view.own.reels.forEach((t) => add(t, 1));
  view.own.stories.forEach((t) => add(t, 2));
  return (
    <div className="grid">
      <div className="panel card-pad span-12">
        <h3>Likes, comments and saves over time</h3>
        <Bars series={[monthSeries(view.likes.map((x) => x.ts), keys), monthSeries(view.comments.map((x) => x.ts), keys), monthSeries(view.saved.map((x) => x.ts), keys)]} labels={keys.map(fmtMonth)} colors={["#FF3D8B", "#FF9F43", "#7C4DFF"]} h={180} />
        <div className="muted" style={{ fontSize: 12, marginTop: 6, display: "flex", gap: 14 }}>
          <span>
            <span style={{ color: "#FF3D8B" }}>■</span> Likes
          </span>
          <span>
            <span style={{ color: "#FF9F43" }}>■</span> Comments
          </span>
          <span>
            <span style={{ color: "#7C4DFF" }}>■</span> Saves
          </span>
        </div>
      </div>
      <TopList title="Top liked accounts" rows={count(view.likes as never, "user")} />
      <TopList title="Top commented-on" rows={count(view.comments as never, "owner")} />
      <TopList title="Top saved from" rows={count(view.saved as never, "user")} />
      <div className="panel card-pad span-12">
        <h3>Your own posts, reels and stories</h3>
        {ownYears.size === 0 ? (
          <p className="muted">Not in your file.</p>
        ) : (
          <div className="table-wrap">
            <table className="people" style={{ minWidth: 0 }}>
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Posts</th>
                  <th>Reels</th>
                  <th>Stories</th>
                </tr>
              </thead>
              <tbody>
                {Array.from(ownYears)
                  .sort((a, b) => b[0] - a[0])
                  .map(([y, r]) => (
                    <tr key={y}>
                      <td>{y}</td>
                      <td>{r[0]}</td>
                      <td>{r[1]}</td>
                      <td>{r[2]}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Followers ---------------- */
function UserList({ title, users, testId }: { title: string; users: string[]; testId: string }) {
  const [q, setQ] = useState("");
  const shown = users.filter((u) => u.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="panel card-pad span-6" data-testid={testId} data-count={users.length}>
      <h3>
        {title} <span className="badge">{fmtNum(users.length)}</span>
      </h3>
      <input className="input" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} aria-label={"Search " + title} style={{ marginBottom: 8 }} />
      <div className="list">
        {shown.slice(0, 500).map((u) => (
          <a key={u} href={`https://www.instagram.com/${encodeURIComponent(u)}/`} target="_blank" rel="noopener noreferrer">
            <Name n={u} at />
            <span aria-hidden>↗</span>
          </a>
        ))}
        {!shown.length && <div className="item muted">Nobody here.</div>}
      </div>
    </div>
  );
}
export function FollowersTab() {
  const { view, stats, data } = useApp();
  const missing = useMissing();
  if (!view || !stats || !data) return null;
  if (missing("followers") && missing("following")) return <MissingCard group="followers" />;
  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>
        Based on your export date ({fmtDate(data.range.last)}). Things may have changed since.
      </p>
      <div className="grid">
        <UserList title="Don't follow you back" users={stats.notBack} testId="list-notback" />
        <UserList title="Fans (you don't follow back)" users={stats.fans} testId="list-fans" />
        <UserList title="Recently unfollowed" users={view.unfollowedRecently.map((u) => u.user)} testId="list-unfollowed" />
        <UserList title="Pending requests you sent" users={view.pendingRequests.map((u) => u.user)} testId="list-pending" />
      </div>
    </>
  );
}

/* ---------------- Ads ---------------- */
export function AdsTab() {
  const { view } = useApp();
  const missing = useMissing();
  const [q, setQ] = useState("");
  const [f, setF] = useState<"uploadedList" | "remarketing" | "storeVisit" | null>(null);
  if (!view) return null;
  if (missing("advertisers") && missing("topics") && missing("viewed")) return <MissingCard group="advertisers" />;
  const ads = view.advertisers.filter((a) => (!q || a.name.toLowerCase().includes(q.toLowerCase())) && (!f || a[f]));
  const rangeOf = (arr: { ts: number }[]) => (arr.length ? `${fmtDate(Math.min(...arr.map((x) => x.ts)))} – ${fmtDate(Math.max(...arr.map((x) => x.ts)))}` : "–");
  const authors = (arr: { author: string }[]) => {
    const m = new Map<string, number>();
    arr.forEach((x) => m.set(x.author, (m.get(x.author) ?? 0) + 1));
    return Array.from(m, ([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
  };
  return (
    <div className="grid">
      <div className="panel card-pad span-6">
        <h3>
          Advertisers <span className="badge">{fmtNum(view.advertisers.length)}</span>
        </h3>
        <input className="input" placeholder="Search advertisers…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search advertisers" style={{ marginBottom: 8 }} />
        <div className="chips" style={{ marginBottom: 8 }}>
          <Chip on={f === "uploadedList"} onClick={() => setF(f === "uploadedList" ? null : "uploadedList")}>
            Uploaded a list with your info
          </Chip>
          <Chip on={f === "remarketing"} onClick={() => setF(f === "remarketing" ? null : "remarketing")}>
            Remarketing
          </Chip>
          <Chip on={f === "storeVisit"} onClick={() => setF(f === "storeVisit" ? null : "storeVisit")}>
            Store visit
          </Chip>
        </div>
        <div className="list" data-testid="ads-list">
          {ads.slice(0, 500).map((a) => (
            <div className="item" key={a.name}>
              <span>{a.name}</span>
              <span className="muted" style={{ fontSize: 12 }}>
                {[a.uploadedList && "list", a.remarketing && "remarketing", a.storeVisit && "store"].filter(Boolean).join(" · ")}
              </span>
            </div>
          ))}
          {!ads.length && <div className="item muted">None.</div>}
        </div>
      </div>
      <div className="panel card-pad span-6">
        <h3>Topics Instagram thinks you like</h3>
        {view.topics.length ? (
          <div className="chips">
            {view.topics.map((t) => (
              <span key={t} className="chip">
                {t}
              </span>
            ))}
          </div>
        ) : (
          <p className="muted">Not in your file.</p>
        )}
      </div>
      <div className="panel card-pad span-6">
        <h3>Recently viewed</h3>
        <p className="muted" style={{ margin: "0 0 8px", fontSize: 14 }}>
          Instagram only keeps these for recent weeks.
        </p>
        <div className="found">
          <div>Ads seen: <b>{fmtNum(view.viewed.ads.length)}</b></div>
          <div className="muted">{rangeOf(view.viewed.ads)}</div>
          <div>Posts seen: <b>{fmtNum(view.viewed.posts.length)}</b></div>
          <div className="muted">{rangeOf(view.viewed.posts)}</div>
          <div>Videos watched: <b>{fmtNum(view.viewed.videos.length)}</b></div>
          <div className="muted">{rangeOf(view.viewed.videos)}</div>
        </div>
      </div>
      <div className="panel card-pad span-6">
        <h3>Top authors of videos and ads you viewed</h3>
        <div className="dbar">
          {authors([...view.viewed.videos, ...view.viewed.ads])
            .slice(0, 10)
            .map((r) => (
              <div className="row" key={r.key}>
                <span className="n">
                  <Name n={r.key} at />
                </span>
                <b>{fmtNum(r.count)}</b>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Search DMs ---------------- */
function highlight(text: string, q: string) {
  const words = q.trim().split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return text;
  const re = new RegExp("(" + words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
  return text.split(re).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p));
}

export function SearchTab() {
  const { view, data, name } = useApp();
  const missing = useMissing();
  const [q, setQ] = useState("");
  const [person, setPerson] = useState("");
  const [kind, setKind] = useState<SearchQuery["kind"]>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [res, setRes] = useState<{ hits: SearchHit[]; total: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [openHit, setOpenHit] = useState<string | null>(null);
  useEffect(() => {
    if (q.trim().length < 2) {
      setRes(null);
      return;
    }
    setBusy(true);
    const t = window.setTimeout(() => {
      workerClient
        .search({ q, threadId: person || undefined, kind, from: from ? new Date(from + "T00:00").getTime() : undefined, to: to ? new Date(to + "T23:59:59").getTime() : undefined })
        .then((r) => {
          setRes(r);
          setBusy(false);
        });
    }, 180);
    return () => clearTimeout(t);
  }, [q, person, kind, from, to]);
  if (missing("messages") || !view || !data) return <MissingCard group="messages" />;
  return (
    <div className="panel card-pad">
      <input className="input" placeholder="Search all your messages…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search messages" data-testid="search-input" autoFocus />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, margin: "10px 0" }}>
        <select className="input" value={person} onChange={(e) => setPerson(e.target.value)} aria-label="Person">
          <option value="">Everyone</option>
          {data.threads
            .slice()
            .sort((a, b) => b.messages.length - a.messages.length)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {name(t.title)}
              </option>
            ))}
        </select>
        <select className="input" value={kind} onChange={(e) => setKind(e.target.value as SearchQuery["kind"])} aria-label="Kind">
          <option value="all">All kinds</option>
          <option value="text">Text</option>
          <option value="link">Links</option>
          <option value="reel">Reels</option>
        </select>
        <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
      </div>
      <p className="muted" style={{ fontSize: 13, margin: "0 0 8px" }}>
        🔒 Search runs on your device.
      </p>
      {busy && !res && (
        <>
          <Skeleton h={56} />
          <div style={{ height: 8 }} />
          <Skeleton h={56} />
        </>
      )}
      {res && (
        <div data-testid="search-results">
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>
            {fmtNum(res.total)} {res.total === 1 ? "match" : "matches"}
            {res.total > res.hits.length ? ` (showing ${res.hits.length})` : ""}
          </div>
          {res.hits.map((h) => {
            const id = h.threadId + ":" + h.index;
            const isOpen = openHit === id;
            return (
              <div className="hit" key={id} onClick={() => setOpenHit(isOpen ? null : id)} data-testid="search-hit">
                <div className="meta">
                  <Name n={h.threadTitle} /> · {fmtDate(h.ts)} · {h.fromOwner ? "You" : name(h.sender)}
                </div>
                {isOpen &&
                  h.context.before.map((c, i) => (
                    <div className="ctx" key={"b" + i}>
                      <b>{c.sender === data.owner.name ? "You" : name(c.sender)}:</b> {c.text}
                    </div>
                  ))}
                <div>{highlight(h.text, q)}</div>
                {isOpen &&
                  h.context.after.map((c, i) => (
                    <div className="ctx" key={"a" + i}>
                      <b>{c.sender === data.owner.name ? "You" : name(c.sender)}:</b> {c.text}
                    </div>
                  ))}
              </div>
            );
          })}
          {!res.hits.length && <p className="muted">Nothing found. Try fewer words.</p>}
        </div>
      )}
    </div>
  );
}
