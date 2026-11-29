import { forwardRef } from "react";
import { APP_NAME, CREATOR, SITE_URL } from "../../content/copy";
import type { CardSpec } from "../story/slides";

/** 1080x1920 story card. Pure markup so it can be rendered to PNG and to string in tests. */
export const ShareCard = forwardRef<HTMLDivElement, { spec: CardSpec; angle: number }>(function ShareCard({ spec, angle }, ref) {
  return (
    <div className="card" ref={ref} data-testid="share-card" style={{ background: `linear-gradient(${angle}deg, var(--g1), var(--g2), var(--g3))` }}>
      <div className="k">{spec.kicker}</div>
      {spec.emoji && <div className="emoji">{spec.emoji}</div>}
      <div className={"big" + (spec.bigText ? " text" : "")}>{spec.big}</div>
      <div className="line">{spec.line}</div>
      <div className="stats">
        {spec.stats.map((s, i) => (
          <div className="stat" key={i}>
            <b>{s.v}</b>
            <span>{s.l}</span>
          </div>
        ))}
      </div>
      <div className="foot">
        <span>{APP_NAME}</span>
        <span>
          made by {CREATOR}
          {SITE_URL && ` · ${SITE_URL}`}
        </span>
      </div>
    </div>
  );
});
