import { motion, useReducedMotion } from "motion/react";
import { fmtHour, localDateKey } from "../../lib/format";

/** 24-hour radial clock. Spokes grow clockwise from midnight; the peak glows. */
export function RadialClock({ hours, size = 260, color = "currentColor", animated = true }: { hours: number[]; size?: number; color?: string; animated?: boolean }) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...hours);
  const peak = hours.indexOf(max);
  const c = size / 2;
  const r0 = size * 0.17;
  const r1 = size * 0.46;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Activity by hour. Peak at ${fmtHour(peak)}.`}>
      <circle cx={c} cy={c} r={r0 - 4} fill="none" stroke={color} strokeOpacity=".25" />
      {hours.map((v, h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
        const len = r0 + (r1 - r0) * (v / max);
        const x1 = c + Math.cos(a) * r0;
        const y1 = c + Math.sin(a) * r0;
        const x2 = c + Math.cos(a) * len;
        const y2 = c + Math.sin(a) * len;
        const isPeak = h === peak;
        return (
          <motion.line
            key={h}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={color}
            strokeWidth={size * 0.034}
            strokeLinecap="round"
            strokeOpacity={isPeak ? 1 : 0.35 + 0.5 * (v / max)}
            style={isPeak ? { filter: `drop-shadow(0 0 ${size * 0.03}px ${color})` } : undefined}
            initial={animated && !reduce ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: 0.25 + h * 0.045, duration: 0.35 }}
          />
        );
      })}
      {[0, 6, 12, 18].map((h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
        return (
          <text key={h} x={c + Math.cos(a) * (r0 - 16)} y={c + Math.sin(a) * (r0 - 16) + 4} fill={color} fillOpacity=".7" fontSize={size * 0.045} textAnchor="middle">
            {h === 0 ? "12a" : h === 12 ? "12p" : h === 6 ? "6a" : "6p"}
          </text>
        );
      })}
    </svg>
  );
}

/** GitHub-style calendar for one year. Squares fill diagonally like a wave. */
export function Heatmap({ days, year, busiest, color = "currentColor", cell = 11, animated = true }: { days: Map<string, number>; year: number; busiest?: string; color?: string; cell?: number; animated?: boolean }) {
  const reduce = useReducedMotion();
  const start = new Date(year, 0, 1);
  const offset = start.getDay();
  const n = (new Date(year + 1, 0, 1).getTime() - start.getTime()) / 86400000;
  let max = 1;
  for (const [k, v] of days) if (k.startsWith(String(year)) && v > max) max = v;
  const gap = 2;
  const weeks = Math.ceil((n + offset) / 7);
  const w = weeks * (cell + gap);
  const h = 7 * (cell + gap);
  const cells = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(year, 0, 1 + i);
    const key = localDateKey(d.getTime());
    const v = days.get(key) ?? 0;
    const col = Math.floor((i + offset) / 7);
    const row = (i + offset) % 7;
    const lvl = v === 0 ? 0.08 : 0.25 + 0.75 * Math.sqrt(v / max);
    const isB = key === busiest;
    // plain rects with a CSS fade: 365 JS-driven animations made this slide's first frame a long task
    cells.push(
      <rect
        key={key}
        x={col * (cell + gap)}
        y={row * (cell + gap)}
        width={cell}
        height={cell}
        rx={2}
        fill={color}
        opacity={lvl}
        className={animated && !reduce ? "hm-in" : undefined}
        style={animated && !reduce ? { animationDelay: `${0.2 + (col + row) * 0.012}s` } : undefined}
      >
        <title>{`${key}: ${v}`}</title>
      </rect>,
    );
    if (isB)
      cells.push(
        <motion.circle
          key="ring"
          cx={col * (cell + gap) + cell / 2}
          cy={row * (cell + gap) + cell / 2}
          r={cell * 1.3}
          fill="none"
          stroke={color}
          strokeWidth={2}
          initial={animated && !reduce ? { scale: 0, opacity: 0 } : false}
          animate={{ scale: [0, 1.4, 1], opacity: 1 }}
          transition={{ delay: 1.3, duration: 0.5 }}
          style={{ transformOrigin: `${col * (cell + gap) + cell / 2}px ${row * (cell + gap) + cell / 2}px` }}
        />,
      );
  }
  return (
    <svg viewBox={`-6 -6 ${w + 12} ${h + 12}`} style={{ width: "100%", height: "auto" }} role="img" aria-label={`Activity calendar for ${year}`}>
      {cells}
    </svg>
  );
}

/** Two circles: followers vs following. The "you follow, they don't" part flashes. */
export function Venn({ followers, following, notBack, color = "currentColor", size = 280, animated = true }: { followers: number; following: number; notBack: number; color?: string; size?: number; animated?: boolean }) {
  const reduce = useReducedMotion();
  const max = Math.max(followers, following, 1);
  const rA = 50 + 40 * Math.sqrt(followers / max);
  const rB = 50 + 40 * Math.sqrt(following / max);
  const anim = animated && !reduce;
  return (
    <svg viewBox="0 0 300 200" width={size} role="img" aria-label={`${followers} followers, ${following} following, ${notBack} don't follow back`}>
      <defs>
        <clipPath id="vennB">
          <circle cx="185" cy="100" r={rB} />
        </clipPath>
        <mask id="vennOnlyB">
          <rect width="300" height="200" fill="#fff" />
          <circle cx="115" cy="100" r={rA} fill="#000" />
        </mask>
      </defs>
      <motion.g initial={anim ? { x: -50 } : false} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.3 }}>
        <circle cx="115" cy="100" r={rA} fill={color} fillOpacity=".22" stroke={color} strokeWidth="2" />
        <text x={115 - rA * 0.45} y="104" fill={color} fontSize="13" textAnchor="middle" fontWeight="700">
          Followers
        </text>
      </motion.g>
      <motion.g initial={anim ? { x: 50 } : false} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.3 }}>
        <motion.circle
          cx="185"
          cy="100"
          r={rB}
          fill="#FF2D55"
          mask="url(#vennOnlyB)"
          initial={anim ? { opacity: 0 } : { opacity: 0.85 }}
          animate={{ opacity: anim ? [0, 0.95, 0.4, 0.95, 0.85] : 0.85 }}
          transition={{ delay: 1.1, duration: 1.2 }}
        />
        <circle cx="185" cy="100" r={rB} fill="none" stroke={color} strokeWidth="2" />
        <text x={185 + rB * 0.45} y="104" fill={color} fontSize="13" textAnchor="middle" fontWeight="700">
          Following
        </text>
      </motion.g>
    </svg>
  );
}

export function Sparkline({ values, color = "currentColor", w = 120, h = 32 }: { values: number[]; color?: string; w?: number; h?: number }) {
  if (values.length < 2) return <svg width={w} height={h} aria-hidden />;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 2 - (v / max) * (h - 4)}`).join(" ");
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <polyline points={`0,${h} ${pts} ${w},${h}`} fill={color} fillOpacity=".15" stroke="none" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Simple vertical bars (monthly / hourly), optionally stacked. */
export function Bars({ series, labels, colors, h = 160 }: { series: number[][]; labels?: string[]; colors: string[]; h?: number }) {
  const n = series[0]?.length ?? 0;
  const totals = Array.from({ length: n }, (_, i) => series.reduce((a, s) => a + (s[i] ?? 0), 0));
  const max = Math.max(1, ...totals);
  const bw = 100 / Math.max(1, n);
  return (
    <div>
      <svg viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" style={{ width: "100%", height: h }} role="img" aria-label="Bar chart">
        {Array.from({ length: n }, (_, i) => {
          let y = h;
          return series.map((s, si) => {
            const bh = ((s[i] ?? 0) / max) * (h - 4);
            y -= bh;
            return <rect key={i + "-" + si} x={i * bw + bw * 0.12} y={y} width={bw * 0.76} height={bh} fill={colors[si]} rx={0.4} />;
          });
        })}
      </svg>
      {labels && (
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-2)", marginTop: 4 }}>
          <span>{labels[0]}</span>
          <span>{labels[Math.floor(labels.length / 2)]}</span>
          <span>{labels[labels.length - 1]}</span>
        </div>
      )}
    </div>
  );
}
