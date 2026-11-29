import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { fmtNum } from "../../lib/format";
import { FakeFeed } from "./FakeFeed";
import { Unwrap } from "./Unwrap";

type Phase = "glow" | "scroll" | "stop" | "unwrap" | "final";

const TARGETS = { likes: 12408, reels: 31992, dms: 8771 };
const HEADLINE = "Your Instagram, unwrapped.";

/**
 * The ~2.8 s hook: feed accelerates (400→4000 px/s), slams to a stop, peels open
 * diagonally, then reveals the big number, headline and CTAs.
 */
export function OpeningScene({ onSample, onOwn }: { onSample: () => void; onOwn: () => void }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>(reduce ? "final" : "glow");
  const [frozenOffset, setFrozenOffset] = useState(0);
  const stripRef = useRef<HTMLDivElement>(null);
  const blurRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cLikes = useRef<HTMLSpanElement>(null);
  const cReels = useRef<HTMLSpanElement>(null);
  const cDms = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (reduce) {
      setPhase("final");
      return;
    }
    let raf = 0;
    let offset = 0;
    let last = 0;
    let start = 0;
    const timers: number[] = [];
    let half = 0;
    const setT = (y: number, blur: number) => {
      // measure once: reading scrollHeight every frame forces a full layout after the counter text changes
      if (!half) half = (stripRef.current?.scrollHeight ?? 4000) / 2;
      const o = ((y % half) + half) % half;
      const tf = `translate3d(0, ${-o}px, 0)`;
      if (stripRef.current) stripRef.current.style.transform = tf;
      if (blurRef.current) {
        blurRef.current.style.transform = tf + " scaleY(1.02)";
        blurRef.current.style.opacity = String(blur);
      }
      return o;
    };
    const tick = (now: number) => {
      if (!start) start = last = now;
      const t = Math.min(1, (now - start) / 1200);
      const speed = 400 + 3600 * t * t;
      offset += (speed * (now - last)) / 1000;
      last = now;
      setT(offset, Math.max(0, (speed - 1200) / 2800));
      const k = t * t;
      if (cLikes.current) cLikes.current.textContent = "♥ " + fmtNum(Math.round(TARGETS.likes * k));
      if (cReels.current) cReels.current.textContent = "▶ " + fmtNum(Math.round(TARGETS.reels * k));
      if (cDms.current) cDms.current.textContent = "✉ " + fmtNum(Math.round(TARGETS.dms * k));
      if (t < 1) raf = requestAnimationFrame(tick);
      else {
        // slam to a stop: 12 px overshoot then spring back
        setPhase("stop");
        const base = offset;
        animate(0, 12, {
          type: "spring",
          stiffness: 400,
          damping: 18,
          velocity: 600,
          onUpdate: (v) => setT(base + v, 0),
        });
        timers.push(
          window.setTimeout(() => {
            animate(12, 0, { type: "spring", stiffness: 400, damping: 18, onUpdate: (v) => setT(base + v, 0) });
          }, 90),
        );
        stageRef.current?.classList.add("shake");
        timers.push(
          window.setTimeout(() => {
            setFrozenOffset(setT(base, 0));
            setPhase("unwrap");
          }, 300),
        );
        timers.push(window.setTimeout(() => setPhase("final"), 800));
      }
    };
    timers.push(
      window.setTimeout(() => {
        setPhase("scroll");
        raf = requestAnimationFrame(tick);
      }, 200),
    );
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, [reduce]);

  const showFeed = phase === "glow" || phase === "scroll" || phase === "stop";
  const revealed = phase === "unwrap" || phase === "final";
  const final = phase === "final";
  const words = HEADLINE.split(" ");

  return (
    <div className="stage" ref={stageRef} data-testid="opening" data-phase={phase}>
      <motion.div className="glow" initial={{ opacity: reduce ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} />
      <svg className="phone-outline" viewBox="0 0 390 844" aria-hidden>
        <motion.rect
          x="1"
          y="1"
          width="388"
          height="842"
          rx="52"
          fill="none"
          stroke="rgba(255,255,255,.3)"
          strokeWidth="1.5"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.2 }}
        />
      </svg>
      <div className="phone">
        {revealed && <div className="reveal" />}
        {showFeed && phase !== "glow" && <FakeFeed ref={stripRef} blurRef={blurRef} />}
        {phase === "unwrap" && <Unwrap offset={frozenOffset} />}
        {revealed && (
          <div className="hero-content">
            <motion.div layout transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <motion.div
                className={"big-number" + (final ? " breathe" : "")}
                initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                animate={{ scale: final ? 0.72 : 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                data-testid="big-number"
              >
                {fmtNum(TARGETS.reels)}
              </motion.div>
              <motion.div initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} style={{ color: "var(--text-2)", marginTop: 4 }}>
                reels watched. Probably more.
              </motion.div>
            </motion.div>
            {final && (
              <>
                <h1 className="hero-title" aria-label={HEADLINE}>
                  {words.map((w, i) => (
                    <motion.span
                      key={i}
                      aria-hidden
                      style={{ display: "inline-block", marginRight: "0.25em" }}
                      initial={reduce ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 + i * 0.06, duration: 0.3 }}
                    >
                      {w}
                    </motion.span>
                  ))}
                </h1>
                <motion.p className="hero-sub" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32, duration: 0.3 }}>
                  Runs 100% in your browser. Your data never leaves your device.
                </motion.p>
                <div className="hero-buttons">
                  <motion.button
                    className="btn primary"
                    onClick={onSample}
                    data-testid="try-sample"
                    initial={reduce ? false : { opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, type: "spring", stiffness: 480, damping: 34 }}
                  >
                    Try with sample data
                  </motion.button>
                  <motion.button
                    className="btn"
                    onClick={onOwn}
                    data-testid="use-own"
                    initial={reduce ? false : { opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5, type: "spring", stiffness: 300, damping: 24 }}
                  >
                    Use my Instagram data
                  </motion.button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      {(phase === "scroll" || phase === "stop") && (
        <div className="counters mono" aria-hidden>
          <span ref={cLikes}>♥ 0</span>
          <span ref={cReels}>▶ 0</span>
          <span ref={cDms}>✉ 0</span>
        </div>
      )}
      {final && <div className="scroll-hint">↓ how it works</div>}
    </div>
  );
}
