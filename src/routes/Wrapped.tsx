import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ShareSheet } from "../components/share/ShareSheet";
import { slidesFor, typeFor, type SlideCtx } from "../components/story/slides";
import { useApp } from "../state/store";

export function Wrapped() {
  const { stats, view, copy, filters, name, isDemo } = useApp();
  const nav = useNavigate();
  const reduce = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [sharing, setSharing] = useState(false);
  const fillRef = useRef<HTMLElement | null>(null);
  const elapsed = useRef(0);
  const held = useRef(false);
  const holdT = useRef<number>();

  const slides = useMemo(() => (stats && view ? slidesFor(stats, view) : []), [stats, view]);
  const type = useMemo(() => (stats && view ? typeFor(stats, view) : "allRounder"), [stats, view]);
  const slide = slides[Math.min(idx, slides.length - 1)];
  const dur = slide?.list ? 8000 : 6000;
  const isLast = idx >= slides.length - 1;

  const go = useCallback(
    (d: number) => {
      elapsed.current = 0;
      setIdx((i) => Math.max(0, Math.min(slides.length - 1, i + d)));
    },
    [slides.length],
  );

  // auto-advance (off under reduced motion, paused while sharing or on last slide)
  useEffect(() => {
    elapsed.current = 0;
  }, [idx]);
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = now - last;
      last = now;
      const stop = paused || sharing || reduce;
      if (!stop) elapsed.current += dt;
      const f = Math.min(1, elapsed.current / dur);
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${reduce ? 1 : f})`;
      if (f >= 1 && !stop && !isLast) {
        go(1);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, sharing, reduce, dur, isLast, go]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (sharing) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "Escape") nav("/dashboard/overview");
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go, sharing, nav]);

  if (!stats || !view) return <Navigate to="/open" replace state={{ cleared: true }} />;
  if (!slide) return null;

  const ctx: SlideCtx = {
    stats,
    view,
    copy,
    hide: filters.hideNames,
    nm: name,
    type,
    onDashboard: (tab = "overview") => nav("/dashboard/" + tab),
    onShare: () => setSharing(true),
  };
  const bg = `linear-gradient(${slide.angle}deg, var(--g1), var(--g2), var(--g3))`;

  const down = () => {
    held.current = false;
    holdT.current = window.setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, 200);
  };
  const up = (d: number) => {
    clearTimeout(holdT.current);
    if (held.current) {
      held.current = false;
      setPaused(false);
      return;
    }
    if (d) go(d);
  };

  return (
    <div className="story-wrap" style={{ background: bg }} data-testid="story" data-slide={slide.id}>
      <div className="story" style={{ background: bg }}>
        <div className="bars" aria-hidden>
          {slides.map((s, i) => (
            <div className="seg" key={s.id + (i === idx ? "-cur" : "")}>
              <i
                ref={i === idx ? (el) => (fillRef.current = el) : undefined}
                style={{ transform: `scaleX(${i < idx ? 1 : 0})` }}
              />
            </div>
          ))}
        </div>
        <div className="story-top">
          <span>
            {isDemo ? "Sample · " : ""}
            {idx + 1}/{slides.length}
          </span>
          <button onClick={() => nav("/dashboard/overview")} data-testid="skip">
            Skip to dashboard →
          </button>
        </div>
        <div className="tapzones">
          <div onPointerDown={down} onPointerUp={() => up(-1)} onPointerLeave={() => clearTimeout(holdT.current)} aria-hidden data-testid="tap-prev" />
          <div onPointerDown={down} onPointerUp={() => up(0)} aria-hidden />
          <div onPointerDown={down} onPointerUp={() => up(1)} onPointerLeave={() => clearTimeout(holdT.current)} aria-hidden data-testid="tap-next" />
        </div>
        <AnimatePresence mode="wait">
          <motion.section
            key={slide.id}
            className="slide-body"
            aria-live="polite"
            aria-roledescription="slide"
            aria-label={`Slide ${idx + 1} of ${slides.length}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            {slide.render(ctx)}
          </motion.section>
        </AnimatePresence>
        {slide.id !== "type" && (
          <button className="btn small share-btn" onClick={() => setSharing(true)} data-testid="share-btn">
            Share this ↗
          </button>
        )}
        {paused && <div className="paused-badge">❚❚ Paused</div>}
        <span className="sr-only">Use left and right arrow keys to move between slides. Space pauses.</span>
      </div>
      {sharing && <ShareSheet slide={slide} ctx={ctx} onClose={() => setSharing(false)} />}
    </div>
  );
}
