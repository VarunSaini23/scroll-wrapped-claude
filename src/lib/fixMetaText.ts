const decoder = typeof TextDecoder !== "undefined" ? new TextDecoder("utf-8", { fatal: true }) : null;

/** Instagram stores UTF-8 bytes as Latin-1 chars ("😂" -> "ðŸ˜‚"). Undo that. */
export function fixMetaText(s: string): string {
  if (!s || !decoder) return s;
  let hasHigh = false;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c > 255) return s;
    if (c > 127) hasHigh = true;
  }
  if (!hasHigh) return s;
  try {
    const bytes = Uint8Array.from(s, (c) => c.charCodeAt(0));
    return decoder.decode(bytes);
  } catch {
    return s;
  }
}
