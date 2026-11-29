import { Link } from "react-router-dom";
import { GUIDE_LAST_CHECKED, GUIDE_STEPS, type GuideStep } from "../content/guide";

/** Simple illustrated phone mockups (not screenshots of Instagram). */
function Mock({ kind }: { kind: GuideStep["mock"] }) {
  const row = (y: number, w: number, hi = false) => (
    <rect key={y} x="12" y={y} width={w} height="12" rx="4" fill={hi ? "#FF3D8B" : "rgba(255,255,255,.22)"} />
  );
  let body: JSX.Element[] = [];
  if (kind === "menu") body = [row(30, 50), row(50, 60), row(70, 70, true), row(90, 55), row(110, 45)];
  if (kind === "account")
    body = [
      <circle key="c" cx="48" cy="52" r="16" fill="url(#g)" />,
      row(78, 72, true),
      row(98, 50),
    ];
  if (kind === "pick")
    body = [0, 1, 2, 3, 4].map((i) => (
      <g key={i}>
        <rect x="12" y={28 + i * 20} width="12" height="12" rx="3" fill={i < 4 ? "#FF3D8B" : "none"} stroke="#fff" strokeOpacity=".5" />
        <rect x="30" y={30 + i * 20} width={36 + ((i * 13) % 20)} height="8" rx="3" fill="rgba(255,255,255,.22)" />
      </g>
    ));
  if (kind === "format")
    body = [
      row(30, 72),
      <g key="j">
        <rect x="12" y="56" width="34" height="22" rx="6" fill="#FF3D8B" />
        <text x="29" y="71" fill="#fff" fontSize="9" textAnchor="middle" fontWeight="700">
          JSON
        </text>
        <rect x="50" y="56" width="34" height="22" rx="6" fill="none" stroke="rgba(255,255,255,.3)" />
        <text x="67" y="71" fill="rgba(255,255,255,.5)" fontSize="9" textAnchor="middle">
          HTML
        </text>
      </g>,
      row(90, 60),
    ];
  if (kind === "create") body = [row(40, 72), row(60, 50), <rect key="b" x="12" y="96" width="72" height="20" rx="10" fill="#FF3D8B" />];
  if (kind === "download")
    body = [
      <g key="z" transform="translate(30 36)">
        <rect width="36" height="46" rx="6" fill="rgba(255,255,255,.18)" />
        <path d="M18 4v26m-6 -4 l6 8 6-8" stroke="#FF9F43" strokeWidth="3" fill="none" />
      </g>,
      row(100, 72, true),
    ];
  return (
    <svg viewBox="0 0 96 140" aria-hidden>
      <defs>
        <linearGradient id="g" x1="0" x2="1">
          <stop offset="0" stopColor="#FF3D8B" />
          <stop offset="1" stopColor="#FF9F43" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="92" height="136" rx="16" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.25)" />
      <rect x="36" y="8" width="24" height="4" rx="2" fill="rgba(255,255,255,.3)" />
      {body}
    </svg>
  );
}

export function Guide() {
  return (
    <main className="screen">
      <Link to="/" className="btn small ghost back">
        ← Back
      </Link>
      <h1>Get your Instagram data</h1>
      <p className="muted">Takes 2 minutes to request. Instagram emails you when it's ready.</p>
      <div className="panel warn" style={{ margin: "18px 0" }} data-testid="json-warning">
        ⚠️ <b>Pick JSON, not HTML.</b> HTML files can't be read.
      </div>
      <div style={{ display: "grid", gap: 12 }}>
        {GUIDE_STEPS.map((s, i) => (
          <div className="guide-step panel" key={s.title}>
            <Mock kind={s.mock} />
            <div>
              <b>
                {i + 1}. {s.title}
              </b>
              <p className="muted" style={{ margin: "6px 0 0", lineHeight: 1.5 }}>
                {s.body}
              </p>
            </div>
          </div>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 13, marginTop: 16 }}>
        Instagram renames its menus often. These steps were last checked in {GUIDE_LAST_CHECKED}.
      </p>
      <Link to="/open" className="btn primary" style={{ marginTop: 12 }}>
        I have my file →
      </Link>
    </main>
  );
}
