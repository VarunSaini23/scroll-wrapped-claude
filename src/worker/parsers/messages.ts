import { fixMetaText } from "../../lib/fixMetaText";
import { isSystemString } from "../../lib/systemStrings";
import type { Msg, MsgKind, Thread } from "../../lib/types";
import { toMs } from "./common";

export interface RawMsg {
  ts: number;
  sender: string;
  kind: MsgKind;
  text?: string;
  link?: string;
}

export interface RawThread {
  id: string;
  title: string;
  participants: string[];
  messages: RawMsg[];
}

export function classify(m: any): { kind: MsgKind; text?: string; link?: string } {
  const content: string | undefined = typeof m.content === "string" ? fixMetaText(m.content) : undefined;
  const link: string | undefined = m.share?.link;
  if (link) {
    const kind: MsgKind = /\/reels?\//.test(link) ? "reel" : /\/p\//.test(link) ? "post" : "link";
    const shareText = typeof m.share?.share_text === "string" ? fixMetaText(m.share.share_text) : undefined;
    return { kind, link, text: content && !isSystemString(content) ? content : shareText };
  }
  if (Array.isArray(m.photos) && m.photos.length) return { kind: "photo" };
  if (Array.isArray(m.videos) && m.videos.length) return { kind: "video" };
  if (Array.isArray(m.audio_files) && m.audio_files.length) return { kind: "voice" };
  if (content !== undefined) {
    if (isSystemString(content)) return { kind: /liked a message|reacted/i.test(content) ? "like" : "other" };
    return { kind: "text", text: content };
  }
  return { kind: "other" };
}

/** Merge one message_<n>.json into the thread map. */
export function addMessageFile(threads: Map<string, RawThread>, threadId: string, json: any): number {
  let t = threads.get(threadId);
  if (!t) {
    t = { id: threadId, title: "", participants: [], messages: [] };
    threads.set(threadId, t);
  }
  if (!t.title && typeof json?.title === "string") t.title = fixMetaText(json.title);
  if (Array.isArray(json?.participants)) {
    for (const p of json.participants) {
      const n = typeof p === "string" ? fixMetaText(p) : p?.name ? fixMetaText(p.name) : undefined;
      if (n && !t.participants.includes(n)) t.participants.push(n);
    }
  }
  const msgs = Array.isArray(json?.messages) ? json.messages : [];
  for (const m of msgs) {
    const ts = toMs(m?.timestamp_ms ?? m?.timestamp);
    if (!ts || typeof m.sender_name !== "string") continue;
    const c = classify(m);
    const raw: RawMsg = { ts, sender: fixMetaText(m.sender_name), kind: c.kind };
    if (c.text) raw.text = c.text;
    if (c.link) raw.link = c.link;
    t.messages.push(raw);
  }
  return msgs.length;
}

/** The owner is the name that appears as a participant in the most threads; ties prefer the profile name. */
export function detectOwner(threads: RawThread[], profileName?: string): string | undefined {
  const counts = new Map<string, number>();
  for (const t of threads) {
    const names = new Set(t.participants.length ? t.participants : t.messages.map((m) => m.sender));
    for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
  }
  let best: string | undefined;
  let bestN = -1;
  for (const [n, c] of counts) {
    if (c > bestN || (c === bestN && profileName && n === profileName)) {
      best = n;
      bestN = c;
    }
  }
  return best ?? profileName;
}

export function finaliseThreads(raw: RawThread[], owner: string): Thread[] {
  return raw
    .map((t) => {
      const participants = t.participants.filter((p) => p !== owner);
      if (!participants.length) {
        for (const m of t.messages) if (m.sender !== owner && !participants.includes(m.sender)) participants.push(m.sender);
      }
      const messages: Msg[] = t.messages
        .sort((a, b) => a.ts - b.ts)
        .map((m) => ({ ...m, fromOwner: m.sender === owner }));
      return {
        id: t.id,
        title: t.title || participants.join(", ") || t.id,
        participants,
        isGroup: participants.length > 1,
        messages,
      };
    })
    .filter((t) => t.messages.length > 0);
}
