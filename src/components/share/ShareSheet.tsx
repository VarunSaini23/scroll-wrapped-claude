import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { APP_NAME } from "../../content/copy";
import { useApp } from "../../state/store";
import type { SlideCtx, SlideDef } from "../story/slides";
import { confettiBurst, Toggle } from "../ui/ui";
import { renderCard, shareOrDownload } from "./renderCard";
import { ShareCard } from "./ShareCard";

export function ShareSheet({ slide, ctx, onClose }: { slide: SlideDef; ctx: SlideCtx; onClose: () => void }) {
  const { copy, toast } = useApp();
  const [hide, setHide] = useState(true); // default on
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const isFollowers = slide.id === "followers";
  const spec = slide.card(ctx, hide || isFollowers);

  // live preview (small)
  useEffect(() => {
    let alive = true;
    let url: string | null = null;
    setPreview(null);
    const t = window.setTimeout(async () => {
      if (!cardRef.current) return;
      try {
        const b = await renderCard(cardRef.current);
        if (!alive) return;
        url = URL.createObjectURL(b);
        setPreview(url);
      } catch {
        /* preview optional */
      }
    }, 60);
    return () => {
      alive = false;
      clearTimeout(t);
      if (url) URL.revokeObjectURL(url);
    };
  }, [hide, slide.id]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const go = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!cardRef.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    setBusy(true);
    try {
      const blob = await renderCard(cardRef.current);
      const res = await shareOrDownload(blob, `scroll-wrapped-${slide.id}.png`, APP_NAME);
      if (res !== "cancelled") {
        confettiBurst(r.left + r.width / 2, r.top + r.height / 2);
        toast(copy.toastSaved({}));
      }
    } catch {
      toast("Couldn't make the card. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div className="sheet-backdrop" onClick={onClose} data-testid="share-sheet">
      <motion.div className="sheet" role="dialog" aria-modal aria-label="Share card" onClick={(e) => e.stopPropagation()} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.22 }}>
        <div className="preview">{preview ? <img src={preview} alt="Card preview" /> : <div style={{ display: "grid", placeItems: "center", height: "100%" }}><div className="spinner" /></div>}</div>
        {isFollowers ? (
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>
            This card never shows names.
          </p>
        ) : (
          <Toggle label="Hide names on the card?" checked={hide} onChange={setHide} testId="hide-names-card" />
        )}
        <button className="btn primary" onClick={go} disabled={busy} data-testid="share-go">
          {busy ? (
            <>
              <span className="spinner" style={{ width: 16, height: 16 }} /> Making your card…
            </>
          ) : (
            copy.shareToStory({})
          )}
        </button>
        <button className="btn ghost" onClick={onClose}>
          Close
        </button>
      </motion.div>
      <div className="card-host" aria-hidden>
        <ShareCard ref={cardRef} spec={spec} angle={slide.angle} />
      </div>
    </div>,
    document.body,
  );
}
