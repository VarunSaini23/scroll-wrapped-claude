import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { yearsIn, type ThemeName } from "../lib/filters";
import { ALL_GROUPS, type DataGroup } from "../lib/types";
import { cache } from "../state/cache";
import { useApp } from "../state/store";
import { ActivityTab, AdsTab, FollowersTab, OverviewTab, PeopleTab, SearchTab } from "../components/dashboard/tabs";
import { Chip, Toggle } from "../components/ui/ui";

export const TABS = [
  { id: "overview", label: "Overview", icon: "✨" },
  { id: "people", label: "People", icon: "💬" },
  { id: "activity", label: "Activity", icon: "❤️" },
  { id: "followers", label: "Followers", icon: "👥" },
  { id: "ads", label: "Ads & interests", icon: "🎯" },
  { id: "search", label: "Search DMs", icon: "🔎" },
] as const;

const THEMES: { id: ThemeName; label: string; g: string }[] = [
  { id: "sunset", label: "Sunset", g: "linear-gradient(135deg,#FF3D8B,#FF9F43,#FFD23F)" },
  { id: "electric", label: "Electric", g: "linear-gradient(135deg,#7C4DFF,#00D4FF,#00FFA3)" },
  { id: "midnight", label: "Midnight", g: "linear-gradient(135deg,#0F1033,#3A1C71,#D76D77)" },
  { id: "mono", label: "Mono", g: "linear-gradient(135deg,#111,#2B2B2B,#555)" },
];

const GROUP_LABEL: Record<DataGroup, string> = {
  messages: "Messages",
  likes: "Likes",
  comments: "Comments",
  saved: "Saved",
  followers: "Followers",
  following: "Following",
  topics: "Your topics",
  advertisers: "Ads information",
  viewed: "Ads & posts viewed",
  searches: "Searches",
  content: "Your posts, reels & stories",
  profile: "Personal information",
};

export function FilterPanel() {
  const { data, filters, setFilters, custom, setCustom, cacheOn, setCacheOn, isDemo, toast } = useApp();
  const nav = useNavigate();
  if (!data) return null;
  const years = yearsIn(data);
  const people = data.threads.filter((t) => filters.includeGroups || !t.isGroup).sort((a, b) => b.messages.length - a.messages.length);
  const toDateInput = (ts?: number) => (ts ? new Date(ts).toISOString().slice(0, 10) : "");
  return (
    <div className="filters-panel" data-testid="filters">
      <div className="label">Date range</div>
      <div className="chips">
        <Chip on={filters.rangeLabel === "all"} onClick={() => setFilters({ rangeLabel: "all" })} testId="range-all">
          All time
        </Chip>
        <Chip on={filters.rangeLabel === "12m"} onClick={() => setFilters({ rangeLabel: "12m" })}>
          Last 12 months
        </Chip>
        {years.map((y) => (
          <Chip key={y} on={filters.rangeLabel === String(y)} onClick={() => setFilters({ rangeLabel: String(y) })} testId={"range-" + y}>
            {y}
          </Chip>
        ))}
        <Chip on={filters.rangeLabel === "custom"} onClick={() => setFilters({ rangeLabel: "custom" })}>
          Custom
        </Chip>
      </div>
      {filters.rangeLabel === "custom" && (
        <div style={{ display: "flex", gap: 8 }}>
          <input className="input" type="date" aria-label="From" value={toDateInput(custom.from)} onChange={(e) => setCustom({ ...custom, from: e.target.value ? new Date(e.target.value + "T00:00").getTime() : undefined })} />
          <input className="input" type="date" aria-label="To" value={toDateInput(custom.to)} onChange={(e) => setCustom({ ...custom, to: e.target.value ? new Date(e.target.value + "T23:59:59").getTime() : undefined })} />
        </div>
      )}
      <Toggle label="Hide names" checked={filters.hideNames} onChange={(v) => setFilters({ hideNames: v })} testId="hide-names" />
      <Toggle label="Include group chats" checked={filters.includeGroups} onChange={(v) => setFilters({ includeGroups: v })} testId="include-groups" />
      <div className="label">Exclude people</div>
      <select
        className="input"
        value=""
        aria-label="Exclude a person"
        onChange={(e) => e.target.value && setFilters({ excluded: [...filters.excluded, e.target.value] })}
        data-testid="exclude-select"
      >
        <option value="">Choose a chat to exclude…</option>
        {people
          .filter((t) => !filters.excluded.includes(t.id))
          .map((t) => (
            <option key={t.id} value={t.id}>
              {filters.hideNames ? t.title.slice(0, 1) + "•••" : t.title}
            </option>
          ))}
      </select>
      {filters.excluded.length > 0 && (
        <div className="chips">
          {filters.excluded.map((id) => {
            const t = data.threads.find((x) => x.id === id);
            return (
              <Chip key={id} on onClick={() => setFilters({ excluded: filters.excluded.filter((x) => x !== id) })}>
                {t ? (filters.hideNames ? t.title.slice(0, 1) + "•••" : t.title) : id} ✕
              </Chip>
            );
          })}
        </div>
      )}
      <div className="label">Language</div>
      <div className="chips">
        <Chip on={filters.lang === "en"} onClick={() => setFilters({ lang: "en" })}>
          English
        </Chip>
        <Chip on={filters.lang === "hi"} onClick={() => setFilters({ lang: "hi" })} testId="lang-hi">
          Hinglish
        </Chip>
      </div>
      <div className="label">Theme</div>
      <div className="chips">
        {THEMES.map((t) => (
          <Chip key={t.id} on={filters.theme === t.id} onClick={() => setFilters({ theme: t.id })} testId={"theme-" + t.id}>
            <span style={{ display: "inline-block", width: 14, height: 14, borderRadius: 7, background: t.g, verticalAlign: "-2px", marginRight: 6 }} />
            {t.label}
          </Chip>
        ))}
      </div>
      <button className="btn primary" onClick={() => nav("/wrapped")} data-testid="replay">
        ▶ Replay story
      </button>
      {!isDemo && (
        <>
          <Toggle label="Remember my data on this device" checked={cacheOn} onChange={setCacheOn} testId="cache-toggle" />
          {cacheOn && (
            <button
              className="btn small ghost"
              onClick={() => {
                cache.forget();
                setCacheOn(false);
                toast("Forgotten. Nothing is stored on this device.");
              }}
            >
              Forget my data
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function WhatWeFound() {
  const { data, lastParseMs, isDemo } = useApp();
  if (!data) return null;
  return (
    <>
      {lastParseMs !== undefined && !isDemo && (
        <p className="muted" style={{ margin: "0 0 10px", fontSize: 14 }} data-testid="parse-ms" data-ms={Math.round(lastParseMs)}>
          🔒 Read in {(lastParseMs / 1000).toFixed(1)} s, on your device.
        </p>
      )}
      <div className="found" data-testid="what-we-found">
        {ALL_GROUPS.map((g) => (
          <div key={g}>
            {data.missing.includes(g) ? "◻️" : "✅"} {GROUP_LABEL[g]}
            {data.missing.includes(g) && <span className="muted"> · Not in your file</span>}
          </div>
        ))}
      </div>
    </>
  );
}

export function MissingCard({ group }: { group: DataGroup }) {
  return (
    <div className="panel card-pad" data-testid={"missing-" + group}>
      <h3>Not in your download</h3>
      <p className="muted" style={{ margin: 0 }}>
        This wasn't in your download. Next time, tick '{GROUP_LABEL[group]}'.{" "}
        <Link to="/guide">How to</Link>
      </p>
    </div>
  );
}

export function Dashboard() {
  const { tab = "overview" } = useParams();
  const { data, filters } = useApp();
  const nav = useNavigate();
  const [sheet, setSheet] = useState(false);
  if (!data) return <Navigate to="/open" replace state={{ cleared: true }} />;
  const current = TABS.find((t) => t.id === tab) ?? TABS[0];
  const activeFilters = (filters.rangeLabel !== "all" ? 1 : 0) + (filters.hideNames ? 1 : 0) + (filters.includeGroups ? 1 : 0) + filters.excluded.length;

  const body = (() => {
    switch (current.id) {
      case "people":
        return <PeopleTab />;
      case "activity":
        return <ActivityTab />;
      case "followers":
        return <FollowersTab />;
      case "ads":
        return <AdsTab />;
      case "search":
        return <SearchTab />;
      default:
        return <OverviewTab />;
    }
  })();

  return (
    <div className="dash" data-testid="dashboard">
      <aside className="dash-side">
        <Link to="/" style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, textDecoration: "none", padding: "4px 14px 14px" }}>
          Scroll Wrapped
        </Link>
        {TABS.map((t) => (
          <button key={t.id} className="tab" aria-current={t.id === current.id ? "page" : undefined} onClick={() => nav("/dashboard/" + t.id)}>
            {t.icon} {t.label}
          </button>
        ))}
        <div style={{ height: 1, background: "var(--panel-border)", margin: "12px 0" }} />
        <FilterPanel />
      </aside>
      <main className="dash-main">
        <nav className="tabrow" aria-label="Dashboard tabs">
          {TABS.map((t) => (
            <Chip key={t.id} on={t.id === current.id} onClick={() => nav("/dashboard/" + t.id)} testId={"tab-" + t.id}>
              {t.icon} {t.label}
            </Chip>
          ))}
        </nav>
        <div className="dash-head">
          <h1>{current.label}</h1>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={current.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
            {body}
          </motion.div>
        </AnimatePresence>
      </main>
      <button className="btn filter-fab" onClick={() => setSheet(true)} data-testid="filters-fab">
        Filters {activeFilters > 0 && <span className="badge">{activeFilters}</span>}
      </button>
      {sheet && (
        <div className="sheet-backdrop" onClick={() => setSheet(false)}>
          <motion.div className="sheet" onClick={(e) => e.stopPropagation()} initial={{ y: 80 }} animate={{ y: 0 }} transition={{ duration: 0.22 }} role="dialog" aria-label="Filters">
            <FilterPanel />
            <button className="btn ghost" onClick={() => setSheet(false)}>
              Done
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
