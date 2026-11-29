import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ShareCard } from "../../src/components/share/ShareCard";
import { ALL_SLIDES, typeFor, type SlideCtx } from "../../src/components/story/slides";
import { COPY } from "../../src/content/copy";
import { applyFilters, DEFAULT_FILTERS } from "../../src/lib/filters";
import { maskName } from "../../src/lib/format";
import { computeStats } from "../../src/lib/stats";
import type { ExportData } from "../../src/lib/types";

const data: ExportData = JSON.parse(readFileSync(resolve(import.meta.dirname, "../../public/sample/sample-export.json"), "utf8"));

function render(hide: boolean, includeGroups = false) {
  const view = applyFilters(data, { ...DEFAULT_FILTERS, includeGroups });
  const stats = computeStats(view);
  const ctx: SlideCtx = {
    stats,
    view,
    copy: COPY.en,
    hide,
    nm: hide ? maskName : (n) => n,
    type: typeFor(stats, view),
    onDashboard: () => {},
    onShare: () => {},
  };
  return ALL_SLIDES.filter((s) => s.has({ stats, view })).map((s) => ({
    id: s.id,
    html: renderToStaticMarkup(createElement(ShareCard, { spec: s.card(ctx, hide), angle: s.angle })),
  }));
}

// Every real-looking full name in the fixture: chat partners, group members and the owner.
const names = Array.from(new Set([data.owner.name, ...data.threads.flatMap((t) => [t.title, ...t.participants])])).filter((n) => n.includes(" "));

describe("share cards with hide names on", () => {
  it("render every slide card", () => {
    expect(render(true).length).toBe(14);
  });
  for (const includeGroups of [false, true]) {
    it(`contain no full names (groups ${includeGroups ? "on" : "off"})`, () => {
      expect(names.length).toBeGreaterThan(20);
      for (const { id, html } of render(true, includeGroups)) {
        const text = html.replace(/<[^>]+>/g, " ");
        for (const n of names) expect(text, `slide ${id} leaks "${n}"`).not.toContain(n);
      }
    });
  }
  it("do show names when hide names is off (sanity check the test can fail)", () => {
    const text = render(false)
      .map((c) => c.html)
      .join(" ");
    expect(names.some((n) => text.includes(n))).toBe(true);
  });
});
