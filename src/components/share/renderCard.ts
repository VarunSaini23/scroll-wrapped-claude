import { toBlob } from "html-to-image";

/** Render the off-screen 1080x1920 card to a PNG blob. Waits for fonts so we never get fallback type. */
export async function renderCard(el: HTMLElement): Promise<Blob> {
  await document.fonts.ready;
  const blob = await toBlob(el, { width: 1080, height: 1920, pixelRatio: 1, cacheBust: false, skipFonts: false });
  if (!blob) throw new Error("render failed");
  return blob;
}

export async function shareOrDownload(blob: Blob, filename: string, title: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], filename, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  const coarse = window.matchMedia?.("(pointer: coarse)").matches;
  if (coarse && nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return "downloaded";
}
