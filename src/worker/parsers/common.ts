import { fixMetaText } from "../../lib/fixMetaText";

/** Normalise seconds or milliseconds to milliseconds. */
export function toMs(v: unknown): number | undefined {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  if (!isFinite(n) || n <= 0) return undefined;
  return n < 1e11 ? n * 1000 : n;
}

type Obj = Record<string, any>;

/** Return the main array of a file: itself if an array, a preferred key, or the first array property. */
export function firstArray(json: unknown, keys: string[] = []): Obj[] {
  if (Array.isArray(json)) return json;
  if (!json || typeof json !== "object") return [];
  const o = json as Obj;
  for (const k of keys) if (Array.isArray(o[k])) return o[k];
  for (const v of Object.values(o)) if (Array.isArray(v)) return v;
  return [];
}

function fromHref(href?: string): string | undefined {
  if (!href) return undefined;
  const m = /instagram\.com\/(?:_u\/)?([A-Za-z0-9._]+)/.exec(href);
  return m && !["p", "reel", "stories", "explore"].includes(m[1]) ? m[1] : undefined;
}

function labelValue(item: Obj, labels: string[]): Obj | undefined {
  const lv = item.label_values;
  if (!Array.isArray(lv)) return undefined;
  const want = labels.map((l) => l.toLowerCase());
  return lv.find((x: Obj) => typeof x?.label === "string" && want.includes(x.label.toLowerCase()));
}

/**
 * Newer exports nest the account: label_values: [{ title: "Owner", dict: [{ dict: [{ label: "Username", value }] }] }].
 * Looks for a label at any depth, preferring the "Owner" / "Media Owner" / "Author" block.
 */
function nestedLabel(node: unknown, labels: string[], depth = 0): string | undefined {
  if (!node || typeof node !== "object" || depth > 8) return undefined;
  if (Array.isArray(node)) {
    for (const x of node) {
      const v = nestedLabel(x, labels, depth + 1);
      if (v) return v;
    }
    return undefined;
  }
  const o = node as Obj;
  if (typeof o.label === "string" && labels.includes(o.label.toLowerCase()) && typeof o.value === "string" && o.value) return o.value;
  return nestedLabel(o.dict, labels, depth + 1) ?? nestedLabel(o.vec, labels, depth + 1);
}

function nestedOwner(item: Obj): string | undefined {
  const lv = item?.label_values;
  if (!Array.isArray(lv)) return undefined;
  const block = lv.find((x: Obj) => /^(owner|media owner|author)$/i.test(String(x?.title ?? x?.label ?? "")) && (x?.dict || x?.vec));
  return nestedLabel(block?.dict ?? block?.vec, ["username"]) ?? nestedLabel(block?.dict ?? block?.vec, ["name"]) ?? nestedLabel(lv, ["username"]);
}

/** Plain values from the newer list layout: label_values: [{ label, vec: [{ value }] }]. */
export function vecValues(json: unknown): string[] {
  const out: string[] = [];
  const walk = (n: any, depth: number) => {
    if (!n || typeof n !== "object" || depth > 6) return;
    if (Array.isArray(n)) return n.forEach((x) => walk(x, depth + 1));
    if (Array.isArray(n.vec)) for (const v of n.vec) if (typeof v?.value === "string" && v.value) out.push(fixMetaText(v.value));
    walk(n.label_values, depth + 1);
  };
  walk(json, 0);
  return out;
}

/** Username from the common item shapes: string_list_data[0].value, title, label_values, href. */
export function extractUser(item: Obj): string | undefined {
  const sld = Array.isArray(item?.string_list_data) ? item.string_list_data[0] : undefined;
  let u: string | undefined = sld?.value || item?.title || undefined;
  if (!u) u = nestedOwner(item);
  if (!u) {
    const lv = labelValue(item, ["Username", "Account", "Owner", "Name"]);
    u = lv?.value;
  }
  if (!u) {
    const smd = item?.string_map_data;
    u = smd?.Username?.value || smd?.Author?.value || smd?.["Media Owner"]?.value;
  }
  if (!u) u = fromHref(sld?.href) || fromHref(labelValue(item, ["URL"])?.href || labelValue(item, ["URL"])?.value);
  return u ? fixMetaText(String(u)) : undefined;
}

/** Timestamp from string_list_data, string_map_data, label_values or the item itself. */
export function extractTs(item: Obj): number | undefined {
  if (!item || typeof item !== "object") return undefined;
  const sld = Array.isArray(item.string_list_data) ? item.string_list_data[0] : undefined;
  let t = toMs(sld?.timestamp) ?? toMs(item.timestamp) ?? toMs(item.creation_timestamp);
  if (t) return t;
  const smd = item.string_map_data;
  if (smd && typeof smd === "object") {
    for (const k of ["Time", "Saved on", "Timestamp", "Date"]) {
      t = toMs(smd[k]?.timestamp);
      if (t) return t;
    }
    for (const v of Object.values(smd) as Obj[]) {
      t = toMs(v?.timestamp);
      if (t) return t;
    }
  }
  const lv = labelValue(item, ["Time", "Timestamp", "Date"]);
  if (lv) return toMs(lv.timestamp ?? lv.value);
  return undefined;
}

export function smdValue(item: Obj, key: string): string | undefined {
  const v = item?.string_map_data?.[key]?.value ?? labelValue(item, [key])?.value;
  if (v == null && /^(media owner|author)$/i.test(key)) {
    const owner = nestedOwner(item);
    return owner ? fixMetaText(owner) : undefined;
  }
  return v == null ? undefined : fixMetaText(String(v));
}
