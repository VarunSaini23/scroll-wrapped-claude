import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Copy } from "../../content/copy";
import { fmtDate, fmtDuration, fmtHour, fmtNum, maskName } from "../../lib/format";
import { pickType, personalityInput, TYPE_EMOJI, type TypeId } from "../../lib/personality";
import type { Stats } from "../../lib/stats";
import type { ExportData } from "../../lib/types";
import { Heatmap, RadialClock, Venn } from "../charts/charts";
import { Avatar, CountUp, Rich } from "../ui/ui";

export interface CardSpec {
  kicker: string;
  big: string;
  bigText?: boolean;
  emoji?: string;
  line: string;
  stats: { v: string; l: string }[];
}

export interface SlideCtx {
  stats: Stats;
  view: ExportData;
  copy: Copy;
  hide: boolean;
  /** name formatter for on-screen slides */
  nm: (n: string) => string;
  type: TypeId;
  onDashboard: (tab?: string) => void;
  onShare: () => void;
}

export interface SlideDef {
  id: string;
  angle: number;
  list?: boolean;
  render: (c: SlideCtx) => ReactNode;
  /** card for sharing; hide = mask people names */
  card: (c: SlideCtx, hide: boolean) => CardSpec;
}

const plain = (s: string) => s.replace(/\*\*/g, "");
const mk = (hide: boolean) => (n: string) => (hide ? maskName(n) : n);
const at = (u: string) => (u.startsWith("@") ? u : "@" + u);

function Title({ text, delay = 0.1 }: { text: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.h2 className="slide-title" initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, type: "spring", stiffness: 220, damping: 24 }}>
      <Rich text={text} />
    </motion.h2>
  );
}
function Sub({ text, delay = 0.5 }: { text: string; delay?: number }) {
  return (
    <motion.p className="slide-sub" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 0.88, y: 0 }} transition={{ delay, duration: 0.4 }}>
      <Rich text={text} />
    </motion.p>
  );
}

/* ---------- 1. Intro: odometer year ---------- */
function Intro({ s, copy }: SlideCtx & { s: Stats }) {
  const now = new Date().getFullYear();
  return (
    <>
      <div className="slide-huge" aria-hidden>
        <CountUp from={s.joinYear} to={Math.max(now, s.joinYear)} duration={1.4} format={(n) => String(Math.round(n))} />
      </div>
      <Title text={copy.introTitle({ joinYear: s.joinYear })} delay={1.3} />
      <Sub text={copy.introSub({ years: s.accountAgeYears })} delay={1.7} />
    </>
  );
}

/* ---------- 2. Likes: heart burst ---------- */
function HeartBurst() {
  const reduce = useReducedMotion();
  const hearts = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        const d = 120 + Math.random() * 100;
        return { i, x: Math.cos(a) * d, y: Math.sin(a) * d, r: (Math.random() - 0.5) * 60, delay: 0.9 + Math.random() * 0.25 };
      }),
    [],
  );
  if (reduce) return null;
  return (
    <div style={{ position: "absolute", left: "50%", top: "50%" }} aria-hidden>
      {hearts.map((h) => (
        <motion.span
          key={h.i}
          style={{ position: "absolute", fontSize: 22 }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
          animate={{ x: h.x, y: h.y, opacity: [0, 1, 0], scale: 1, rotate: h.r }}
          transition={{ delay: h.delay, duration: 1.1, ease: "easeOut" }}
        >
          ❤️
        </motion.span>
      ))}
    </div>
  );
}
/** Font size that keeps a big number on one line inside the slide, whatever its length. */
export const fitHuge = (text: string) => `min(140px, ${Math.round(150 / Math.max(4, text.length))}cqw)`;

function Likes({ stats: s, copy }: SlideCtx) {
  return (
    <>
      <div style={{ position: "relative" }}>
        <div className="slide-huge" style={{ fontSize: fitHuge(fmtNum(s.likes)) }}>
          <CountUp to={s.likes} />
        </div>
        <HeartBurst />
      </div>
      <Title text={copy.likesTitle({ n: fmtNum(s.likes) })} delay={0.9} />
      <Sub text={copy.likesSub({ perDay: fmtNum(s.likesPerDay) })} delay={1.3} />
    </>
  );
}

/* ---------- 3. Crush account: bars ---------- */
function BarRows({ rows, delay = 0.5, split }: { rows: { label: ReactNode; value: number; b?: number; glow?: boolean; lead?: ReactNode }[]; delay?: number; split?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.value + (split ? r.b ?? 0 : 0)));
  return (
    <div className="barlist">
      {rows.map((r, i) => {
        const tot = r.value + (split ? r.b ?? 0 : 0);
        return (
          <motion.div
            className="row"
            key={i}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: delay + i * 0.09 }}
            style={r.glow ? { padding: "6px 10px", margin: "0 -10px", borderRadius: 14, boxShadow: "0 0 0 2px color-mix(in srgb, var(--on) 60%, transparent), 0 0 24px color-mix(in srgb, var(--on) 40%, transparent)" } : undefined}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: r.glow ? 700 : 500, minWidth: 0 }}>
              {r.lead}
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
            </span>
            <b className="num">{fmtNum(tot)}</b>
            <div className="bar">
              <motion.i style={{ width: `${(r.value / max) * 100}%` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: delay + 0.2 + i * 0.09, duration: 0.6, ease: [0.16, 1, 0.3, 1] }} />
              {split && <motion.i className="b" style={{ width: `${((r.b ?? 0) / max) * 100}%` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: delay + 0.5 + i * 0.09, duration: 0.6 }} />}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
function Crush({ stats: s, copy, nm }: SlideCtx) {
  const top = s.topLiked[0];
  return (
    <>
      <Title text={copy.crushTitle({ user: nm(at(top.key)), count: fmtNum(top.count) })} />
      <BarRows rows={s.topLiked.slice(0, 5).map((r, i) => ({ label: nm(at(r.key)), value: r.count, glow: i === 0 }))} delay={0.6} />
    </>
  );
}

/* ---------- 4. Reel partner: reels arc between avatars ---------- */
function Reel({ stats: s, copy, nm, hide }: SlideCtx) {
  const r = s.topReel!;
  const reduce = useReducedMotion();
  const flights = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ i, delay: 0.6 + Math.pow(i / 14, 0.6) * 1.8 })), []);
  return (
    <>
      <Title text={copy.reelTitle({ name: nm(r.name) })} />
      <div style={{ position: "relative", height: 150, display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: "0 8px" }}>
        <div style={{ textAlign: "center" }}>
          <Avatar name="You" size={64} />
          <div className="num" style={{ fontWeight: 700, fontSize: 22, marginTop: 6 }}>
            <CountUp to={r.count} duration={2.4} delay={0.5} />
          </div>
        </div>
        {!reduce &&
          flights.map((f) => (
            <motion.span
              key={f.i}
              aria-hidden
              style={{ position: "absolute", left: 30, bottom: 70, fontSize: 22 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 1, 0], x: [0, 90, 180, 230], y: [0, -80, -80, 0] }}
              transition={{ delay: f.delay, duration: 0.7 - f.i * 0.025, ease: "easeInOut" }}
            >
              🎬
            </motion.span>
          ))}
        <div style={{ textAlign: "center" }}>
          <Avatar name={r.name} size={64} hide={hide} />
          <div className="num" style={{ fontWeight: 700, fontSize: 22, marginTop: 6 }}>
            <CountUp to={r.back} duration={2.4} delay={0.5} />
          </div>
        </div>
      </div>
      <Sub text={copy.reelSub({ count: fmtNum(r.count), back: fmtNum(r.back) })} delay={1.2} />
    </>
  );
}

/* ---------- 5. Top 5 in DMs ---------- */
function Top5({ stats: s, copy, nm, hide }: SlideCtx) {
  const quiet = s.people.length < 10;
  const top = s.people.slice(0, 5);
  return (
    <>
      <Title text={quiet ? copy.quietTitle({}) : copy.topTitle({})} />
      <div className="barlist">
        {top.map((p, i) => (
          <motion.div key={p.threadId} initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 + i * 0.12, type: "spring", stiffness: 380, damping: 14 }}>
            <BarRows rows={[{ label: nm(p.name), value: p.mine, b: p.theirs, lead: <Avatar name={p.name} size={36} hide={hide} /> }]} split delay={0.9 + i * 0.08} />
          </motion.div>
        ))}
      </div>
      <div className="slide-sub" style={{ fontSize: 13, display: "flex", gap: 16 }}>
        <span>■ You</span>
        <span style={{ opacity: 0.55 }}>■ Them</span>
      </div>
    </>
  );
}

/* ---------- 6. Reply speed: stopwatches ---------- */
function Stopwatch({ ms, label, maxMs }: { ms: number; label: string; maxMs: number }) {
  const reduce = useReducedMotion();
  const target = 360 * 2 + (Math.min(ms, maxMs) / maxMs) * 330;
  return (
    <div style={{ textAlign: "center" }}>
      <svg width="110" height="124" viewBox="0 0 110 124" aria-hidden>
        <rect x="47" y="0" width="16" height="10" rx="3" fill="currentColor" />
        <circle cx="55" cy="68" r="48" fill="none" stroke="currentColor" strokeWidth="5" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <line key={i} x1={55 + Math.cos(a) * 38} y1={68 + Math.sin(a) * 38} x2={55 + Math.cos(a) * 43} y2={68 + Math.sin(a) * 43} stroke="currentColor" strokeWidth="2" />;
        })}
        <motion.line
          x1="55"
          y1="68"
          x2="55"
          y2="30"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          style={{ transformOrigin: "55px 68px" }}
          initial={{ rotate: reduce ? target : 0 }}
          animate={{ rotate: target }}
          transition={{ duration: 1.8, ease: [0.2, 0.7, 0.3, 1], delay: 0.5 }}
        />
        <circle cx="55" cy="68" r="5" fill="currentColor" />
      </svg>
      <div style={{ fontWeight: 700, fontSize: 20 }}>{fmtDuration(ms)}</div>
      <div style={{ fontSize: 13, opacity: 0.8 }}>{label}</div>
    </div>
  );
}
function Reply({ stats: s, copy, nm }: SlideCtx) {
  const p = s.replyPerson!;
  const max = Math.max(p.yourMedian, p.theirMedian) * 1.1;
  return (
    <>
      <Title text={copy.replyTitle({ name: nm(p.name), you: fmtDuration(p.yourMedian), them: fmtDuration(p.theirMedian) })} />
      <div style={{ display: "flex", justifyContent: "space-around" }}>
        <Stopwatch ms={p.yourMedian} label="You" maxMs={max} />
        <Stopwatch ms={p.theirMedian} label={nm(p.name)} maxMs={max} />
      </div>
      <Sub text={p.yourMedian <= p.theirMedian ? copy.replyFaster({}) : copy.replySlower({})} delay={2.3} />
    </>
  );
}

/* ---------- 7. Conversation starter: tug of war ---------- */
function Starter({ stats: s, copy }: SlideCtx) {
  const reduce = useReducedMotion();
  const pct = s.startPct;
  const verdict = pct >= 60 ? copy.starterFirst({}) : pct <= 40 ? copy.starterCome({}) : copy.starterFair({});
  // rope knot moves toward whoever starts more
  const shift = (pct - 50) * 1.6;
  return (
    <>
      <Title text={copy.starterTitle({ pct: Math.round(pct) })} />
      <div style={{ position: "relative", height: 80, margin: "10px 0" }} aria-hidden>
        <div style={{ position: "absolute", left: 0, right: 0, top: 38, height: 6, borderRadius: 3, background: "repeating-linear-gradient(90deg, currentColor 0 8px, transparent 8px 12px)", opacity: 0.8 }} />
        <span style={{ position: "absolute", left: 0, top: 0, fontWeight: 700 }}>You</span>
        <span style={{ position: "absolute", right: 0, top: 0, fontWeight: 700 }}>Them</span>
        <div style={{ position: "absolute", left: "50%", top: 22, bottom: 22, width: 2, background: "currentColor", opacity: 0.4 }} />
        <motion.div
          style={{ position: "absolute", left: "calc(50% - 14px)", top: 27, width: 28, height: 28, borderRadius: 8, background: "currentColor" }}
          initial={{ x: reduce ? -shift : 0 }}
          animate={{ x: reduce ? -shift : [0, -shift - 30, -shift + 18, -shift - 8, -shift] }}
          transition={{ duration: 1.8, delay: 0.5, ease: "easeInOut" }}
        />
      </div>
      <Sub text={verdict} delay={1.6} />
    </>
  );
}

/* ---------- 8. Clock ---------- */
function Clock({ stats: s, copy }: SlideCtx) {
  return (
    <>
      <Title text={copy.clockTitle({ hour: fmtHour(s.peakHour) })} />
      <div style={{ display: "grid", placeItems: "center" }}>
        <RadialClock hours={s.hours} size={250} />
      </div>
      {s.nightPct >= 20 && <Sub text={copy.clockOwl({ pct: Math.round(s.nightPct) })} delay={1.6} />}
    </>
  );
}

/* ---------- 9. Year grid ---------- */
function Grid({ stats: s, copy }: SlideCtx) {
  return (
    <>
      <div className="slide-huge" style={{ fontSize: 64 }}>
        {s.heatYear}
      </div>
      <Heatmap days={s.days} year={s.heatYear} busiest={s.busiestInYear?.date} cell={11} />
      {s.busiestInYear && <Title text={copy.gridTitle({ date: fmtDate(new Date(s.busiestInYear.date + "T12:00").getTime()), count: fmtNum(s.busiestInYear.count) })} delay={1.4} />}
    </>
  );
}

/* ---------- 10. Followers ---------- */
function Followers({ stats: s, view, copy, onDashboard }: SlideCtx) {
  return (
    <>
      <Title text={copy.followersTitle({ followers: fmtNum(view.followers.length), following: fmtNum(view.following.length) })} />
      <div style={{ display: "grid", placeItems: "center" }}>
        <Venn followers={view.followers.length} following={view.following.length} notBack={s.notBack.length} size={290} />
      </div>
      <Sub text={copy.followersSub({ n: fmtNum(s.notBack.length) })} delay={1.4} />
      <div className="interactive">
        <button className="btn small" style={{ color: "inherit", borderColor: "currentColor", background: "transparent" }} onClick={() => onDashboard("followers")} data-testid="see-who">
          {copy.followersSee({})} →
        </button>
      </div>
    </>
  );
}

/* ---------- 11. Topics: chips falling into a jar (tiny custom spring) ---------- */
function ChipJar({ topics }: { topics: string[] }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; r: number }[]>([]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const W = el.clientWidth;
    const H = el.clientHeight;
    const chips = Array.from(el.querySelectorAll<HTMLElement>(".tchip"));
    const sizes = chips.map((c) => ({ w: c.offsetWidth, h: c.offsetHeight }));
    // pack: place chips row by row from the bottom to get resting spots
    const rest: { x: number; y: number }[] = [];
    let x = 8;
    let y = H - 8;
    let rowH = 0;
    sizes.forEach((s) => {
      if (x + s.w > W - 8) {
        x = 8 + Math.random() * 12;
        y -= rowH + 6;
        rowH = 0;
      }
      rest.push({ x, y: y - s.h });
      x += s.w + 6;
      rowH = Math.max(rowH, s.h);
    });
    const order = rest.map((_, i) => i);
    const state = rest.map((r, i) => ({ x: r.x, y: -60 - i * 26, vy: 0, r: (Math.random() - 0.5) * 30, tr: (Math.random() - 0.5) * 10 }));
    if (reduce) {
      setPos(rest.map((r) => ({ x: r.x, y: r.y, r: 0 })));
      return;
    }
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      let moving = false;
      order.forEach((i) => {
        const s = state[i];
        const target = rest[i].y;
        // gravity then a stiff spring once it hits its resting spot
        if (s.y < target) s.vy += 1800 * dt;
        else s.vy += (target - s.y) * 400 * dt - s.vy * 18 * dt;
        s.y += s.vy * dt;
        s.r += (s.tr - s.r) * 6 * dt;
        if (Math.abs(s.vy) > 2 || Math.abs(target - s.y) > 0.5) moving = true;
      });
      setPos(state.map((s) => ({ x: s.x, y: s.y, r: s.r })));
      if (moving) raf = requestAnimationFrame(step);
    };
    const start = window.setTimeout(() => (raf = requestAnimationFrame(step)), 500);
    return () => {
      clearTimeout(start);
      cancelAnimationFrame(raf);
    };
  }, [topics, reduce]);
  return (
    <div className="chip-jar" ref={ref}>
      {topics.map((t, i) => (
        <span key={t} className="tchip" style={{ transform: pos[i] ? `translate(${pos[i].x}px, ${pos[i].y}px) rotate(${pos[i].r}deg)` : "translate(0,-80px)", left: 0, top: 0 }}>
          {t}
        </span>
      ))}
    </div>
  );
}
function Topics({ view, copy }: SlideCtx) {
  const topics = useMemo(() => {
    const t = [...view.topics];
    if (t.length <= 20) return t;
    for (let i = t.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [t[i], t[j]] = [t[j], t[i]];
    }
    return t.slice(0, 20);
  }, [view.topics]);
  return (
    <>
      <Title text={copy.topicsTitle({})} />
      <ChipJar topics={topics} />
    </>
  );
}

/* ---------- 12. Advertisers: credits roll ---------- */
function Credits({ names }: { names: string[] }) {
  const reduce = useReducedMotion();
  const cols = [0, 1, 2].map((c) => names.filter((_, i) => i % 3 === c).slice(0, 40));
  return (
    <div className="credits" aria-hidden>
      {cols.map((col, ci) => (
        <motion.div key={ci} className="col" initial={{ y: reduce ? -200 : 240 }} animate={{ y: -Math.max(0, col.length * 19 - 240) }} transition={{ duration: 2.2, ease: [0.3, 0, 0.2, 1], delay: 0.3 + ci * 0.08 }}>
          {col.map((n, i) => (
            <span key={i}>{n}</span>
          ))}
        </motion.div>
      ))}
    </div>
  );
}
function Ads({ view, copy }: SlideCtx) {
  const n = view.advertisers.length;
  const up = view.advertisers.filter((a) => a.uploadedList).length;
  return (
    <>
      <Credits names={view.advertisers.map((a) => a.name)} />
      <motion.div initial={{ scale: 2.4, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: -3 }} transition={{ delay: 2.3, type: "spring", stiffness: 500, damping: 18 }}>
        <Title text={copy.adsTitle({ n: fmtNum(n) })} delay={2.3} />
      </motion.div>
      {up > 0 && <Sub text={copy.adsSub({ n: fmtNum(up) })} delay={2.7} />}
      <p style={{ fontSize: 12, opacity: 0.75, margin: 0 }}>{copy.adsNote({})}</p>
    </>
  );
}

/* ---------- 13. Searches ---------- */
function Searches({ stats: s, copy, hide, view }: SlideCtx) {
  const top = topSearchFor(s, view, hide)!;
  return (
    <>
      <div className="slide-huge" style={{ fontSize: 96 }}>
        🔎
      </div>
      <Title text={copy.searchTitle({ value: top.key, n: top.count })} />
      <Sub text={`${fmtNum(s.searchCount)} searches in total.`} delay={0.8} />
    </>
  );
}
/** In hide-names mode, account searches are hidden. */
function topSearchFor(s: Stats, view: ExportData, hide: boolean) {
  if (!hide) return s.topSearch;
  const counts = new Map<string, number>();
  for (const q of view.searches) if (q.kind !== "account") counts.set(q.value, (counts.get(q.value) ?? 0) + 1);
  let best: { key: string; count: number } | undefined;
  for (const [key, count] of counts) if (!best || count > best.count) best = { key, count };
  return best;
}

/* ---------- 14. Type card ---------- */
export function typeStats(c: SlideCtx, hide: boolean): { v: string; l: string }[] {
  const s = c.stats;
  const m = mk(hide);
  switch (c.type) {
    case "midnight":
      return [
        { v: Math.round(s.nightPct) + "%", l: "after midnight" },
        { v: fmtHour(s.peakHour), l: "peak hour" },
        { v: fmtNum(s.messagesSent), l: "messages sent" },
      ];
    case "reelDealer":
      return [
        { v: fmtNum(s.reelsSent), l: "reels sent" },
        { v: s.topReel ? m(s.topReel.name).split(" ")[0] : "–", l: "reel partner" },
        { v: fmtNum(s.messagesSent), l: "messages sent" },
      ];
    case "doubleTapper":
      return [
        { v: fmtNum(s.likes), l: "likes" },
        { v: fmtNum(s.likesPerDay), l: "per day" },
        { v: s.topLiked[0] ? m(at(s.topLiked[0].key)) : "–", l: "top account" },
      ];
    case "instant":
      return [
        { v: fmtDuration(s.overallYourMedian), l: "your reply" },
        { v: Math.round(s.startPct) + "%", l: "chats you start" },
        { v: fmtNum(s.messagesSent), l: "messages sent" },
      ];
    case "mainCharacter":
      return [
        { v: 100 - Math.round(s.startPct) + "%", l: "they text first" },
        { v: fmtNum(c.view.followers.length), l: "followers" },
        { v: fmtNum(s.messagesTotal), l: "messages" },
      ];
    case "commenter":
      return [
        { v: fmtNum(c.view.comments.length), l: "comments" },
        { v: s.topCommented[0] ? m(at(s.topCommented[0].key)) : "–", l: "most commented" },
        { v: fmtNum(s.likes), l: "likes" },
      ];
    case "collector":
      return [
        { v: fmtNum(c.view.saved.length), l: "saved" },
        { v: s.topSaved[0] ? m(at(s.topSaved[0].key)) : "–", l: "most saved from" },
        { v: fmtNum(s.likes), l: "likes" },
      ];
    default:
      return [
        { v: fmtNum(s.likes), l: "likes" },
        { v: fmtNum(s.messagesTotal), l: "messages" },
        { v: s.accountAgeYears + "y", l: "on Instagram" },
      ];
  }
}
function TypeSlide(c: SlideCtx) {
  const { copy, type } = c;
  const t = copy.types[type];
  const reduce = useReducedMotion();
  return (
    <>
      <motion.div style={{ textAlign: "center", fontSize: 17, opacity: 0.85 }} initial={{ opacity: 0 }} animate={{ opacity: 0.85 }}>
        {copy.typeKicker({})}
      </motion.div>
      <div style={{ perspective: 1000 }}>
        <motion.div className="type-card" initial={reduce ? { opacity: 0 } : { rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ delay: 0.3, type: "spring", stiffness: 90, damping: 14 }} data-testid="type-card">
          <div className="holo" />
          <div style={{ fontSize: 72, lineHeight: 1 }}>{TYPE_EMOJI[type]}</div>
          <h2 className="slide-title" style={{ marginTop: 10 }}>
            {t.name}
          </h2>
          <p className="slide-sub" style={{ margin: "8px 0 0" }}>
            {t.line}
          </p>
          <div className="type-stats">
            {typeStats(c, c.hide).map((x) => (
              <div key={x.l}>
                <b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.v}</b>
                <span>{x.l}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
      <motion.div className="story-actions interactive" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}>
        <button className="btn primary" onClick={c.onShare} data-testid="share-type">
          {copy.shareToStory({})}
        </button>
        <button className="btn" onClick={c.onShare}>
          {copy.saveImage({})}
        </button>
        <button className="btn" onClick={() => c.onDashboard()} data-testid="see-dashboard">
          {copy.seeDashboard({})}
        </button>
      </motion.div>
    </>
  );
}

/* ---------- registry ---------- */
export const ALL_SLIDES: (SlideDef & { has: (c: { stats: Stats; view: ExportData }) => boolean })[] = [
  {
    id: "intro",
    angle: 160,
    has: ({ stats }) => stats.joinYear > 2000,
    render: (c) => <Intro {...c} s={c.stats} />,
    card: (c) => ({ kicker: plain(c.copy.introTitle({ joinYear: c.stats.joinYear })), big: String(c.stats.accountAgeYears), line: plain(c.copy.introSub({ years: c.stats.accountAgeYears })), stats: baseStats(c) }),
  },
  {
    id: "likes",
    angle: 200,
    has: ({ stats }) => stats.likes > 0,
    render: (c) => <Likes {...c} />,
    card: (c) => ({ kicker: "Posts liked", big: fmtNum(c.stats.likes), line: plain(c.copy.likesSub({ perDay: fmtNum(c.stats.likesPerDay) })), stats: baseStats(c) }),
  },
  {
    id: "crush",
    angle: 120,
    list: true,
    has: ({ stats }) => stats.topLiked.length > 0,
    render: (c) => <Crush {...c} />,
    card: (c, hide) => ({
      kicker: "The account you like the most",
      big: mk(hide)(at(c.stats.topLiked[0].key)),
      bigText: true,
      line: `${fmtNum(c.stats.topLiked[0].count)} likes`,
      stats: c.stats.topLiked.slice(1, 4).map((r) => ({ v: fmtNum(r.count), l: mk(hide)(at(r.key)) })),
    }),
  },
  {
    id: "reel",
    angle: 230,
    has: ({ stats }) => !!stats.topReel && stats.topReel.count > 0,
    render: (c) => <Reel {...c} />,
    card: (c, hide) => ({
      kicker: "My reel partner",
      big: mk(hide)(c.stats.topReel!.name),
      bigText: true,
      line: `${fmtNum(c.stats.topReel!.count)} reels sent. ${fmtNum(c.stats.topReel!.back)} back.`,
      stats: [
        { v: fmtNum(c.stats.reelsSent), l: "reels sent" },
        { v: fmtNum(c.stats.messagesSent), l: "messages sent" },
        { v: fmtNum(c.stats.people.length), l: "people" },
      ],
    }),
  },
  {
    id: "top5",
    angle: 140,
    list: true,
    has: ({ stats }) => stats.people.length > 0,
    render: (c) => <Top5 {...c} />,
    card: (c, hide) => ({
      kicker: "My top people in DMs",
      big: fmtNum(c.stats.messagesTotal),
      line: "messages. Top 3: " + c.stats.people.slice(0, 3).map((p) => mk(hide)(p.name)).join(", "),
      stats: c.stats.people.slice(0, 3).map((p) => ({ v: fmtNum(p.total), l: mk(hide)(p.name) })),
    }),
  },
  {
    id: "reply",
    angle: 190,
    has: ({ stats }) => !!stats.replyPerson,
    render: (c) => <Reply {...c} />,
    card: (c, hide) => {
      const p = c.stats.replyPerson!;
      return {
        kicker: `Reply speed with ${mk(hide)(p.name)}`,
        big: fmtDuration(p.yourMedian),
        bigText: true,
        line: `Me. They take ${fmtDuration(p.theirMedian)}.`,
        stats: [
          { v: fmtDuration(p.yourMedian), l: "my median" },
          { v: fmtDuration(p.theirMedian), l: "theirs" },
          { v: Math.round(c.stats.startPct) + "%", l: "chats I start" },
        ],
      };
    },
  },
  {
    id: "starter",
    angle: 100,
    has: ({ stats }) => stats.people.length > 0 && stats.messagesTotal > 0,
    render: (c) => <Starter {...c} />,
    card: (c) => {
      const pct = c.stats.startPct;
      return { kicker: "Conversations I start", big: Math.round(pct) + "%", line: plain(pct >= 60 ? c.copy.starterFirst({}) : pct <= 40 ? c.copy.starterCome({}) : c.copy.starterFair({})), stats: baseStats(c) };
    },
  },
  {
    id: "clock",
    angle: 170,
    has: ({ stats }) => stats.hours.some((h) => h > 0),
    render: (c) => <Clock {...c} />,
    card: (c) => ({ kicker: "I'm most active at", big: fmtHour(c.stats.peakHour), bigText: true, line: c.stats.nightPct >= 20 ? plain(c.copy.clockOwl({ pct: Math.round(c.stats.nightPct) })) : `${Math.round(c.stats.nightPct)}% of my activity is after midnight.`, stats: baseStats(c) }),
  },
  {
    id: "grid",
    angle: 210,
    has: ({ stats }) => !!stats.busiestInYear,
    render: (c) => <Grid {...c} />,
    card: (c) => ({
      kicker: `My busiest day in ${c.stats.heatYear}`,
      big: fmtDate(new Date(c.stats.busiestInYear!.date + "T12:00").getTime()),
      bigText: true,
      line: `${fmtNum(c.stats.busiestInYear!.count)} actions in one day.`,
      stats: baseStats(c),
    }),
  },
  {
    id: "followers",
    angle: 135,
    has: ({ view }) => view.followers.length > 0 || view.following.length > 0,
    render: (c) => <Followers {...c} />,
    // never names on this card
    card: (c) => ({
      kicker: "Followers check",
      big: fmtNum(c.stats.notBack.length),
      line: "people I follow don't follow me back.",
      stats: [
        { v: fmtNum(c.view.followers.length), l: "followers" },
        { v: fmtNum(c.view.following.length), l: "following" },
        { v: fmtNum(c.stats.fans.length), l: "fans" },
      ],
    }),
  },
  {
    id: "topics",
    angle: 250,
    list: true,
    has: ({ view }) => view.topics.length > 0,
    render: (c) => <Topics {...c} />,
    card: (c) => ({ kicker: "Instagram's ads think I'm into", big: c.view.topics.slice(0, 3).join(", "), bigText: true, line: `+${Math.max(0, c.view.topics.length - 3)} more topics`, stats: baseStats(c) }),
  },
  {
    id: "ads",
    angle: 150,
    list: true,
    has: ({ view }) => view.advertisers.length > 0,
    render: (c) => <Ads {...c} />,
    card: (c) => ({
      kicker: "Advertisers with my information",
      big: fmtNum(c.view.advertisers.length),
      line: `${fmtNum(c.view.advertisers.filter((a) => a.uploadedList).length)} of them uploaded a list with my details.`,
      stats: baseStats(c),
    }),
  },
  {
    id: "search",
    angle: 115,
    has: ({ stats }) => stats.searchCount >= 5 && !!stats.topSearch,
    render: (c) => <Searches {...c} />,
    card: (c, hide) => {
      const t = topSearchFor(c.stats, c.view, hide) ?? { key: "–", count: 0 };
      return { kicker: "My most searched", big: t.key, bigText: true, line: `${t.count} times`, stats: baseStats(c) };
    },
  },
  {
    id: "type",
    angle: 160,
    list: true,
    has: () => true,
    render: (c) => <TypeSlide {...c} />,
    card: (c, hide) => ({ kicker: plain(c.copy.typeKicker({})), emoji: TYPE_EMOJI[c.type], big: c.copy.types[c.type].name, bigText: true, line: c.copy.types[c.type].line, stats: typeStats(c, hide) }),
  },
];

function baseStats(c: SlideCtx) {
  return [
    { v: fmtNum(c.stats.likes), l: "likes" },
    { v: fmtNum(c.stats.messagesTotal), l: "messages" },
    { v: c.stats.accountAgeYears + "y", l: "on Instagram" },
  ];
}

export function slidesFor(stats: Stats, view: ExportData): SlideDef[] {
  return ALL_SLIDES.filter((s) => s.has({ stats, view }));
}

export function typeFor(stats: Stats, view: ExportData): TypeId {
  return pickType(personalityInput(stats, view.comments.length, view.saved.length));
}
