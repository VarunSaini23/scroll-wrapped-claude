import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { jobs } from "../state/jobs";
import type { InputItem } from "../worker/readZip";

export const ERRORS: Record<string, { title: string; body: string; html?: boolean }> = {
  html: {
    title: "This looks like the HTML version.",
    body: "Pick JSON, not HTML. HTML files can't be read. Request a new download and choose Format: JSON.",
    html: true,
  },
  notInstagram: {
    title: "This doesn't look like an Instagram export.",
    body: "We couldn't find any Instagram files in it. Make sure you picked the zip Instagram sent you.",
  },
  corrupt: {
    title: "We couldn't open this file.",
    body: "The zip seems damaged or incomplete. Try downloading it again from Instagram.",
  },
  unknown: {
    title: "Something went wrong.",
    body: "We couldn't read this file. Try again, or download a fresh copy from Instagram.",
  },
};

function fromFileList(list: FileList | null): InputItem[] {
  if (!list) return [];
  return Array.from(list).map((f) => ({ path: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name, file: f }));
}

/** Walk a dropped directory with webkitGetAsEntry. */
async function walk(entry: FileSystemEntry, out: InputItem[]): Promise<void> {
  if (entry.isFile) {
    const file = await new Promise<File>((res, rej) => (entry as FileSystemFileEntry).file(res, rej));
    out.push({ path: entry.fullPath.replace(/^\//, ""), file });
    return;
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((res, rej) => reader.readEntries(res, rej));
    if (!batch.length) break;
    for (const e of batch) await walk(e, out);
  }
}

async function fromDataTransfer(dt: DataTransfer): Promise<InputItem[]> {
  const out: InputItem[] = [];
  const entries = Array.from(dt.items)
    .map((i) => i.webkitGetAsEntry?.())
    .filter((e): e is FileSystemEntry => !!e);
  if (entries.length) {
    for (const e of entries) await walk(e, out);
    return out;
  }
  return fromFileList(dt.files);
}

export function Open() {
  const nav = useNavigate();
  const loc = useLocation();
  const errCode = (loc.state as { error?: string; cleared?: boolean } | null)?.error;
  const cleared = (loc.state as { cleared?: boolean } | null)?.cleared;
  const err = errCode ? ERRORS[errCode] ?? ERRORS.unknown : null;
  const [over, setOver] = useState(false);
  const [pageDrag, setPageDrag] = useState(false);
  const [unzipping, setUnzipping] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirRef = useRef<HTMLInputElement>(null);

  const start = useCallback(
    (items: InputItem[]) => {
      if (!items.length) return;
      jobs.set({ kind: "files", items });
      setUnzipping(true);
      window.setTimeout(() => nav("/parsing"), 380);
    },
    [nav],
  );

  // drop anywhere on the page
  useEffect(() => {
    let depth = 0;
    const enter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      depth++;
      setPageDrag(true);
    };
    const leave = () => {
      depth = Math.max(0, depth - 1);
      if (!depth) setPageDrag(false);
    };
    const overFn = (e: DragEvent) => e.preventDefault();
    const drop = async (e: DragEvent) => {
      e.preventDefault();
      depth = 0;
      setPageDrag(false);
      setOver(false);
      if (e.dataTransfer) start(await fromDataTransfer(e.dataTransfer));
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", overFn);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", overFn);
      window.removeEventListener("drop", drop);
    };
  }, [start]);

  return (
    <main className="screen">
      <Link to="/" className="btn small ghost back">
        ← Back
      </Link>
      <h1>Open your Instagram file</h1>
      <p className="muted">It's opened right here in your browser. Nothing is uploaded.</p>

      {cleared && (
        <div className="panel" style={{ padding: 16, margin: "14px 0" }} data-testid="cleared">
          🔒 For your privacy, your data is cleared when you close or refresh the page.
        </div>
      )}

      {err && (
        <div className="panel err" style={{ margin: "14px 0" }} role="alert" data-testid="open-error" data-code={errCode}>
          <b>{err.title}</b>
          <p style={{ margin: "6px 0 0" }}>{err.body}</p>
          {err.html && (
            <Link to="/guide" className="btn small" style={{ marginTop: 10 }}>
              Show me how
            </Link>
          )}
        </div>
      )}

      <div
        className={"dropzone" + (over ? " over" : "")}
        style={{ margin: "18px 0" }}
        onClick={() => fileRef.current?.click()}
        onDragEnter={() => setOver(true)}
        onDragLeave={() => setOver(false)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileRef.current?.click()}
        data-testid="dropzone"
      >
        <svg className="ants" aria-hidden>
          <rect x="1" y="1" rx="24" style={{ width: "calc(100% - 2px)", height: "calc(100% - 2px)" }} />
        </svg>
        <ZipIcon open={unzipping} />
        <div style={{ fontWeight: 700, fontSize: 18, marginTop: 10 }}>Tap to choose your zip</div>
        <div className="muted" style={{ fontSize: 14, marginTop: 4 }}>
          or drop it here. Got several parts? Pick them all.
        </div>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept=".zip,application/zip"
        multiple
        hidden
        data-testid="file-input"
        onChange={(e) => start(fromFileList(e.target.files))}
      />
      <input
        ref={dirRef}
        type="file"
        hidden
        data-testid="dir-input"
        {...({ webkitdirectory: "", directory: "" } as Record<string, string>)}
        onChange={(e) => start(fromFileList(e.target.files))}
      />
      <button className="btn ghost small" onClick={() => dirRef.current?.click()}>
        My file got unzipped into a folder
      </button>

      <div className="panel warn" style={{ marginTop: 22 }}>
        ⚠️ <b>Pick JSON, not HTML.</b> HTML files can't be read. <Link to="/guide">Don't have the file yet?</Link>
      </div>
      <p className="muted" style={{ fontSize: 13, marginTop: 18 }}>
        🔒 Processing happens on your device. No account, no server, no tracking.
      </p>
      {pageDrag && <div className="full-drop">Drop your zip or folder</div>}
    </main>
  );
}

function ZipIcon({ open }: { open: boolean }) {
  return (
    <svg width="64" height="76" viewBox="0 0 64 76" aria-hidden style={{ display: "block", margin: "0 auto" }}>
      <rect x="2" y="2" width="60" height="72" rx="10" fill="rgba(255,255,255,.1)" stroke="rgba(255,255,255,.35)" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={i % 2 ? 32 : 26} y={8 + i * 7} width="6" height="5" rx="1" fill="#FF9F43" />
      ))}
      <rect
        x="25"
        y="10"
        width="14"
        height="12"
        rx="3"
        fill="#FF3D8B"
        style={{ transition: "transform 360ms cubic-bezier(.6,0,.4,1)", transform: open ? "translateY(42px)" : "none" }}
      />
    </svg>
  );
}
