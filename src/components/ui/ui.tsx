import { animate, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { fmtNum, initials, maskName } from "../../lib/format";
import { useApp } from "../../state/store";

export function CountUp({ to, from = 0, duration = 1.2, format = fmtNum, delay = 0 }: { to: number; from?: number; duration?: number; format?: (n: number) => string; delay?: number }) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : from);
  useEffect(() => {
    if (reduce) {
      setV(to);
      return;
    }
    const c = animate(from, to, { duration, delay, ease: [0.16, 1, 0.3, 1], onUpdate: setV });
    return () => c.stop();
  }, [to, from, duration, delay, reduce]);
  return <span className="num">{format(v)}</span>;
}

export function Toggle({ label, checked, onChange, testId }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; testId?: string }) {
  return (
    <label className="toggle" data-testid={testId}>
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" aria-hidden>
        <span className="knob" />
      </span>
    </label>
  );
}

export function Chip({ on, onClick, children, testId }: { on?: boolean; onClick?: () => void; children: ReactNode; testId?: string }) {
  return (
    <button type="button" className="chip" aria-pressed={!!on} onClick={onClick} data-testid={testId}>
      {children}
    </button>
  );
}

export function Skeleton({ h = 120 }: { h?: number }) {
  return <div className="skeleton" style={{ height: h }} />;
}

export function Toast() {
  const { toastMsg } = useApp();
  return (
    <div className="toast-wrap" aria-live="polite">
      {toastMsg && (
        <div className="toast" key={toastMsg} style={{ animation: "toastIn 260ms var(--ease-out)" }}>
          {toastMsg}
        </div>
      )}
      <style>{`@keyframes toastIn{from{transform:translateY(30px);opacity:0}}`}</style>
    </div>
  );
}

/** Name that blurs out into initials when "Hide names" is on. */
export function Name({ n, at }: { n: string; at?: boolean }) {
  const { filters } = useApp();
  const full = (at ? "@" : "") + n;
  return (
    <span className={"name-mask" + (filters.hideNames ? " hidden" : "")}>
      <span className="full" aria-hidden={filters.hideNames}>
        {full}
      </span>
      <span className="ini" aria-hidden={!filters.hideNames}>
        {maskName(full)}
      </span>
    </span>
  );
}

const AV_COLORS = ["#FF3D8B", "#FF9F43", "#7C4DFF", "#00D4FF", "#00C98D", "#D76D77", "#3A1C71", "#FFB000"];
export function Avatar({ name, size = 40, hide }: { name: string; size?: number; hide?: boolean }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const label = hide ? initials(name).slice(0, 1) : initials(name);
  return (
    <span className="avatar" style={{ width: size, height: size, background: AV_COLORS[h % AV_COLORS.length], fontSize: size * 0.36 }} aria-hidden>
      {label}
    </span>
  );
}

/** Render **bold** markers from copy strings. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : <Fragment key={i}>{p}</Fragment>))}
    </>
  );
}

export function useHoldPause(onChange: (paused: boolean) => void) {
  const t = useRef<number>();
  return {
    onPointerDown: () => {
      t.current = window.setTimeout(() => onChange(true), 180);
    },
    onPointerUp: () => {
      window.clearTimeout(t.current);
      onChange(false);
    },
  };
}

export function confettiBurst(x: number, y: number) {
  const colors = ["#FF3D8B", "#FF9F43", "#FFD23F", "#7C4DFF", "#00D4FF"];
  for (let i = 0; i < 20; i++) {
    const el = document.createElement("div");
    el.className = "confetti";
    el.style.left = x + "px";
    el.style.top = y + "px";
    el.style.background = colors[i % colors.length];
    document.body.appendChild(el);
    const a = Math.random() * Math.PI * 2;
    const d = 60 + Math.random() * 90;
    el.animate(
      [
        { transform: "translate(0,0) rotate(0)", opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - 40}px) rotate(${Math.random() * 540}deg)`, opacity: 0 },
      ],
      { duration: 900, easing: "cubic-bezier(.2,.8,.3,1)" },
    ).onfinish = () => el.remove();
  }
}
