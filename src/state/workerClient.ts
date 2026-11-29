import type { WorkerIn, WorkerOut } from "../worker/parse.worker";
import type { SearchQuery, SearchHit } from "../worker/searchIndex";
import type { ExportData, Progress } from "../lib/types";
import type { InputItem } from "../worker/readZip";

type Listener = (m: WorkerOut) => void;

class WorkerClient {
  private w: Worker | null = null;
  private listeners = new Set<Listener>();
  private searchId = 0;
  indexed = false;

  private get worker(): Worker {
    if (!this.w) {
      this.w = new Worker(new URL("../worker/parse.worker.ts", import.meta.url), { type: "module" });
      this.w.onmessage = (e: MessageEvent<WorkerOut>) => {
        if (e.data.type === "indexed") this.indexed = true;
        this.listeners.forEach((l) => l(e.data));
      };
    }
    return this.w;
  }

  private send(m: WorkerIn) {
    this.worker.postMessage(m);
  }

  on(l: Listener) {
    this.worker; // ensure created
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  parse(items: InputItem[], onProgress: (p: Progress) => void): Promise<{ data: ExportData; ms: number }> {
    this.indexed = false;
    if (this.pendingIndex) clearTimeout(this.pendingIndex.timer);
    this.pendingIndex = null;
    return new Promise((resolve, reject) => {
      const off = this.on((m) => {
        if (m.type === "progress") onProgress(m.progress);
        else if (m.type === "done") {
          off();
          resolve({ data: m.data, ms: m.ms });
        } else if (m.type === "error") {
          off();
          reject(Object.assign(new Error(m.message), { code: m.code }));
        }
      });
      this.send({ type: "parse", items });
    });
  }

  private pendingIndex: { data: ExportData; timer: number } | null = null;

  /** Copying a big dataset to the worker blocks the main thread, so it can be deferred past an animation. */
  index(data: ExportData, deferMs = 0) {
    this.indexed = false;
    if (this.pendingIndex) clearTimeout(this.pendingIndex.timer);
    this.pendingIndex = { data, timer: window.setTimeout(() => this.flushIndex(), deferMs) };
  }

  private flushIndex() {
    if (!this.pendingIndex) return;
    clearTimeout(this.pendingIndex.timer);
    const { data } = this.pendingIndex;
    this.pendingIndex = null;
    this.send({ type: "index", data });
  }

  search(query: SearchQuery): Promise<{ hits: SearchHit[]; total: number }> {
    this.flushIndex();
    const id = ++this.searchId;
    return new Promise((resolve) => {
      const off = this.on((m) => {
        if (m.type === "searchResult" && m.id === id) {
          off();
          resolve(m.result);
        }
      });
      this.send({ type: "search", id, query });
    });
  }
}

export const workerClient = new WorkerClient();
