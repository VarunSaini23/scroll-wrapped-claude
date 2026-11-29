import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { COPY, type Copy } from "../content/copy";
import { applyFilters, DEFAULT_FILTERS, rangeFor, type Filters } from "../lib/filters";
import { maskName } from "../lib/format";
import { computeStats, type Stats } from "../lib/stats";
import type { ExportData } from "../lib/types";
import { cache } from "./cache";
import { workerClient } from "./workerClient";

interface Ctx {
  data: ExportData | null;
  isDemo: boolean;
  setData: (d: ExportData | null, demo?: boolean) => void;
  filters: Filters;
  setFilters: (f: Partial<Filters>) => void;
  custom: { from?: number; to?: number };
  setCustom: (c: { from?: number; to?: number }) => void;
  view: ExportData | null;
  stats: Stats | null;
  copy: Copy;
  /** Display a person/account name respecting "Hide names". */
  name: (n: string) => string;
  cacheOn: boolean;
  setCacheOn: (on: boolean) => void;
  toast: (msg: string) => void;
  toastMsg: string | null;
  lastParseMs?: number;
  setLastParseMs: (ms: number) => void;
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setDataRaw] = useState<ExportData | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [filters, setFiltersRaw] = useState<Filters>(DEFAULT_FILTERS);
  const [custom, setCustom] = useState<{ from?: number; to?: number }>({});
  const [cacheOn, setCacheOnRaw] = useState(cache.enabled());
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [lastParseMs, setLastParseMs] = useState<number>();

  const setData = useCallback((d: ExportData | null, demo = false) => {
    setDataRaw(d);
    setIsDemo(demo);
    setFiltersRaw((f) => ({ ...f, rangeLabel: "all", excluded: [], from: undefined, to: undefined }));
    if (d && !demo && cache.enabled()) cache.save(d);
  }, []);

  const setFilters = useCallback((p: Partial<Filters>) => setFiltersRaw((f) => ({ ...f, ...p })), []);

  const setCacheOn = useCallback(
    (on: boolean) => {
      cache.setEnabled(on);
      setCacheOnRaw(on);
      if (on && data && !isDemo) cache.save(data);
      if (!on) cache.forget();
    },
    [data, isDemo],
  );

  // load cached data on startup if the user opted in
  useEffect(() => {
    if (!cache.enabled()) return;
    cache.load().then((d) => {
      if (d) {
        setDataRaw(d);
        workerClient.index(d);
      }
    });
  }, []);

  const range = useMemo(() => (data ? rangeFor(filters.rangeLabel, data, custom) : {}), [data, filters.rangeLabel, custom]);
  const view = useMemo(
    () => (data ? applyFilters(data, { ...range, includeGroups: filters.includeGroups, excluded: filters.excluded }) : null),
    [data, range, filters.includeGroups, filters.excluded],
  );
  const stats = useMemo(() => (view ? computeStats(view) : null), [view]);

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    window.setTimeout(() => setToastMsg((cur) => (cur === m ? null : cur)), 3000);
  }, []);

  const name = useCallback((n: string) => (filters.hideNames ? maskName(n) : n), [filters.hideNames]);

  useEffect(() => {
    document.documentElement.dataset.theme = filters.theme;
  }, [filters.theme]);

  const value: Ctx = {
    data,
    isDemo,
    setData,
    filters: { ...filters, ...range },
    setFilters,
    custom,
    setCustom,
    view,
    stats,
    copy: COPY[filters.lang],
    name,
    cacheOn,
    setCacheOn,
    toast,
    toastMsg,
    lastParseMs,
    setLastParseMs,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("no app context");
  return c;
}
