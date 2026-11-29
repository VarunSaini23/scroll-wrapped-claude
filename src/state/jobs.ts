import type { InputItem } from "../worker/readZip";

export type Job = { kind: "sample" } | { kind: "files"; items: InputItem[] };

let pending: Job | null = null;

export const jobs = {
  set(j: Job) {
    pending = j;
  },
  take(): Job | null {
    const j = pending;
    pending = null;
    return j;
  },
};

let sampleText: Promise<string> | null = null;
let sample: Promise<unknown> | null = null;

/** Download the sample (no parsing), cheap enough to run while the opening scene plays. */
export function prefetchSample(): Promise<string> {
  sampleText ??= fetch("/sample/sample-export.json")
    .then((r) => {
      if (!r.ok) throw new Error("sample " + r.status);
      return r.text();
    })
    .catch((e) => {
      sampleText = null;
      throw e;
    });
  return sampleText;
}

/** Parse the sample. JSON.parse of 2.5 MB is a long task, so callers run this when no animation needs the main thread. */
export function loadSample(): Promise<unknown> {
  sample ??= prefetchSample()
    .then((t) => JSON.parse(t))
    .catch((e) => {
      sample = null;
      throw e;
    });
  return sample;
}