import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { fmtNum } from "../lib/format";
import type { ExportData, Progress } from "../lib/types";
import { jobs, loadSample, type Job } from "../state/jobs";
import { useApp } from "../state/store";
import { workerClient } from "../state/workerClient";

const MIN_MS = 1200;
const SAMPLE_MIN_MS = 450;
const ICONS = ["💬", "❤️", "🎬", "💬", "❤️", "✨", "🎬", "💬"];

function phaseLine(p: Progress | null): string {
  if (!p) return "Opening your file…";
  switch (p.phase) {
    case "opening":
      return "Opening your file…";
    case "reading":
    case "messages":
      return p.peopleSoFar ? `Reading ${fmtNum(p.peopleSoFar)} chats…` : "Reading your chats…";
    case "likes":
      return `Counting ${fmtNum(p.likesSoFar)} likes…`;
    case "follows":
      return "Checking who follows you back…";
    default:
      return "Almost done…";
  }
}

export function Parsing() {
  const nav = useNavigate();
  const { setData, setLastParseMs } = useApp();
  const reduce = useReducedMotion();
  const [job] = useState<Job | null>(() => jobs.take());
  const [p, setP] = useState<Progress | null>(null);
  const [frac, setFrac] = useState(0.04);
  const started = useRef(false);

  useEffect(() => {
    if (!job || started.current) return;
    started.current = true;
    const t0 = performance.now();
    const finish = (data: ExportData, demo: boolean, ms: number) => {
      setFrac(1);
      const wait = Math.max(0, (demo ? SAMPLE_MIN_MS : MIN_MS) - (performance.now() - t0));
      window.setTimeout(() => {
        setData(data, demo);
        setLastParseMs(ms);
        nav("/wrapped", { replace: true });
      }, wait);
    };
    if (job.kind === "sample") {
      // fake progress for the demo so the vortex reads
      let f = 0.05;
      const iv = window.setInterval(() => {
        f = Math.min(0.92, f + 0.09);
        setFrac(f);
        setP({ phase: f < 0.4 ? "messages" : f < 0.7 ? "likes" : "follows", filesDone: 0, filesTotal: 0, messagesSoFar: Math.round(14001 * f), likesSoFar: Math.round(23418 * f), peopleSoFar: Math.round(90 * f) });
      }, 90);
      loadSample()
        .then((raw) => {
          const d = raw as ExportData;
          clearInterval(iv);
          workerClient.index(d, 2500);
          setP({ phase: "finishing", filesDone: 1, filesTotal: 1, messagesSoFar: d.threads.reduce((a, t) => a + t.messages.length, 0), likesSoFar: d.likes.length, peopleSoFar: d.threads.length });
          finish(d, true, performance.now() - t0);
        })
        .catch(() => {
          clearInterval(iv);
          nav("/open", { replace: true, state: { error: "unknown" } });
        });
      return;
    }
    workerClient
      .parse(job.items, (pr) => {
        setP(pr);
        if (pr.filesTotal) setFrac(Math.max(0.05, Math.min(0.97, pr.filesDone / pr.filesTotal)));
      })
      .then(({ data, ms }) => finish(data, false, ms))
      .catch((e: Error & { code?: string }) => nav("/open", { replace: true, state: { error: e.code ?? "unknown" } }));
  }, [job, nav, setData, setLastParseMs]);

  const particles = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2 + Math.random() * 0.4;
        const r = 180 + Math.random() * 60;
        return { i, icon: ICONS[i % ICONS.length], x: Math.cos(a) * r, y: Math.sin(a) * r, d: Math.random() * 1.2 };
      }),
    [],
  );

  if (!job) return <Navigate to="/open" replace />;
  const speed = 1.8 - frac * 1.1; // faster as progress rises

  return (
    <main className="parsing" data-testid="parsing">
      <h1 style={{ fontSize: 36 }}>Unwrapping…</h1>
      <div className="muted" aria-live="polite" data-testid="phase-line">
        {phaseLine(p)}
      </div>
      <div className="vortex" aria-hidden>
        <div className="ring" />
        {!reduce &&
          particles.map((pt) => (
            <motion.span
              key={pt.i}
              className="particle"
              initial={{ x: pt.x, y: pt.y, opacity: 0, scale: 1 }}
              animate={{ x: [pt.x, pt.y * 0.3, 0], y: [pt.y, -pt.x * 0.3, 0], opacity: [0, 1, 0], scale: [1, 0.9, 0.2] }}
              transition={{ duration: speed, delay: pt.d, repeat: Infinity, ease: "easeIn" }}
              style={{ marginLeft: -10, marginTop: -12 }}
            >
              {pt.icon}
            </motion.span>
          ))}
      </div>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(frac * 100)}>
        <div className="fill" style={{ transform: `scaleX(${frac})` }} />
      </div>
      <div className="live-counters mono">
        <div>
          <b>{fmtNum(p?.messagesSoFar ?? 0)}</b>messages
        </div>
        <div>
          <b>{fmtNum(p?.likesSoFar ?? 0)}</b>likes
        </div>
        <div>
          <b>{fmtNum(p?.peopleSoFar ?? 0)}</b>people
        </div>
      </div>
      <p className="muted" style={{ fontSize: 13, position: "absolute", bottom: "calc(20px + var(--safe-bottom))" }}>
        🔒 Processing on your device. Nothing is uploaded.
      </p>
    </main>
  );
}
