import { forwardRef, memo } from "react";

const GRADS = [
  ["#FF3D8B", "#7C4DFF"],
  ["#FF9F43", "#FF3D8B"],
  ["#00D4FF", "#7C4DFF"],
  ["#FFD23F", "#FF9F43"],
  ["#3A1C71", "#D76D77"],
  ["#00FFA3", "#00D4FF"],
  ["#7C4DFF", "#1B1F3B"],
  ["#D76D77", "#FFD23F"],
];

function Heart() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path d="M12 21s-7.5-4.6-9.5-9.2C1 8.3 3.2 4.5 7 4.5c2.1 0 3.6 1.1 5 3 1.4-1.9 2.9-3 5-3 3.8 0 6 3.8 4.5 7.3C19.5 16.4 12 21 12 21z" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="2" />
    </svg>
  );
}

const Card = ({ i }: { i: number }) => {
  const [a, b] = GRADS[i % GRADS.length];
  return (
    <div className="post-card">
      <div className="head">
        <div className="av" style={{ background: `linear-gradient(135deg, ${b}, ${a})` }} />
        <div className="line" style={{ width: 70 + ((i * 37) % 60) }} />
      </div>
      <div className="img" style={{ background: `radial-gradient(circle at ${30 + ((i * 23) % 40)}% 35%, ${a}, ${b} 70%)` }} />
      <div className="foot">
        <Heart />
        <div className="line" style={{ width: "45%" }} />
      </div>
      <div className="line" style={{ width: "70%", marginTop: 8, opacity: 0.6 }} />
    </div>
  );
};

/** A strip of abstract post cards, rendered twice so it can loop. */
export const FeedStrip = memo(function FeedStrip() {
  const cards = Array.from({ length: 8 }, (_, i) => <Card key={i} i={i} />);
  return (
    <>
      {cards}
      {Array.from({ length: 8 }, (_, i) => (
        <Card key={"b" + i} i={i} />
      ))}
    </>
  );
});

export const FakeFeed = forwardRef<HTMLDivElement, { blurRef?: React.Ref<HTMLDivElement>; offset?: number }>(function FakeFeed({ blurRef, offset = 0 }, ref) {
  return (
    <div className="feed">
      <div className="feed-strip" ref={ref} style={{ transform: `translate3d(0, ${-offset}px, 0)` }}>
        <FeedStrip />
      </div>
      {/* pre-blurred copy, faded in with speed for a vertical motion-blur look */}
      <div className="feed-strip" ref={blurRef} style={{ transform: `translate3d(0, ${-offset}px, 0) scaleY(1.02)`, filter: "blur(7px)", opacity: 0 }}>
        <FeedStrip />
      </div>
    </div>
  );
});
