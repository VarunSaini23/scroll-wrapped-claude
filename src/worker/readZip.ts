import { BlobReader, TextWriter, ZipReader, configure } from "@zip.js/zip.js";

configure({ useWebWorkers: false });

export interface InputItem {
  path: string;
  file: Blob;
}

export interface Entry {
  path: string;
  text(): Promise<string>;
}

export interface Collected {
  entries: Entry[];
  jsonCount: number;
  htmlCount: number;
  readers: ZipReader<unknown>[];
}

export class ZipError extends Error {}

/** List every JSON entry across zips and loose (folder) files. Media is never extracted. */
export async function collectEntries(items: InputItem[]): Promise<Collected> {
  const out: Collected = { entries: [], jsonCount: 0, htmlCount: 0, readers: [] };
  for (const item of items) {
    const lower = item.path.toLowerCase();
    if (lower.endsWith(".zip")) {
      let reader: ZipReader<unknown>;
      let list;
      try {
        reader = new ZipReader(new BlobReader(item.file));
        list = await reader.getEntries();
      } catch (e) {
        throw new ZipError(`Could not open ${item.path}`);
      }
      out.readers.push(reader);
      for (const e of list) {
        if (e.directory) continue;
        const name = e.filename.toLowerCase();
        if (name.endsWith(".html")) out.htmlCount++;
        if (!name.endsWith(".json")) continue;
        out.jsonCount++;
        out.entries.push({
          path: e.filename,
          text: () => (e as any).getData(new TextWriter("utf-8")) as Promise<string>,
        });
      }
    } else if (lower.endsWith(".json")) {
      out.jsonCount++;
      out.entries.push({ path: item.path, text: () => item.file.text() });
    } else if (lower.endsWith(".html")) {
      out.htmlCount++;
    }
  }
  return out;
}
