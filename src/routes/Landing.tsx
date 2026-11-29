import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { OpeningScene } from "../components/opening/OpeningScene";
import { jobs, loadSample, prefetchSample } from "../state/jobs";

const FAQ: [string, string][] = [
  ["Is my data uploaded?", "No. The file is opened by your browser on your device. You can turn on airplane mode after the page loads to check."],
  ["Why does it need the JSON format?", "The HTML format is made for reading, not for counting. JSON lets the site count everything."],
  ["How long does Instagram take?", "Usually minutes to a few hours, sometimes a couple of days."],
  ["Some numbers look small.", "Instagram only includes some things (like videos watched) for recent weeks. The app shows the real date range for each."],
  ["Does it work on iPhone?", "Yes, in Safari. Save the zip to Files, then pick it here."],
];

export function Landing() {
  useEffect(() => {
    // download during the opening, parse once it has finished (about 2.8 s) so the hook never drops frames
    const t1 = window.setTimeout(() => prefetchSample().catch(() => {}), 400);
    const t2 = window.setTimeout(() => loadSample().catch(() => {}), 3200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);
  const nav = useNavigate();
  const sample = () => {
    jobs.set({ kind: "sample" });
    nav("/parsing");
  };
  return (
    <div className="landing-hero">
      <OpeningScene onSample={sample} onOwn={() => nav("/open")} />
      <aside className="side">
        <h2>How it works</h2>
        <div className="steps">
          <div className="step panel">
            <span className="icon bob">⬇️</span>
            <div>
              <b>① Download your data from Instagram</b>
              <div className="muted">
                Takes a few taps. <Link to="/guide">Show me how</Link>
              </div>
            </div>
          </div>
          <div className="step panel">
            <span className="icon bob" style={{ animationDelay: ".4s" }}>
              📂
            </span>
            <div>
              <b>② Open the file here</b>
              <div className="muted">The zip stays on your device.</div>
            </div>
          </div>
          <div className="step panel">
            <span className="icon bob" style={{ animationDelay: ".8s" }}>
              ✨
            </span>
            <div>
              <b>③ Watch your Wrapped</b>
              <div className="muted">Then dig into the dashboard.</div>
            </div>
          </div>
        </div>

        <h2>Prove it's private</h2>
        <div className="airplane panel" data-testid="prove-private">
          <span className="ap-toggle" aria-hidden />
          <div>Turn on airplane mode after this page loads. It still works.</div>
        </div>

        <h2>FAQ</h2>
        <div className="faq panel">
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
        <footer className="footer" style={{ padding: "10px 0" }}>
          Made by @varunontech · Not affiliated with Instagram or Meta.
        </footer>
      </aside>
    </div>
  );
}
