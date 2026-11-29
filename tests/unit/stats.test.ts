import { describe, expect, it } from "vitest";
import { applyFilters } from "../../src/lib/filters";
import { pickType, type PersonalityInput } from "../../src/lib/personality";
import { busiestDay, computeStats, conversationStarts, daily, followGaps, hourly, likesPerDay, longestStreak, median, nightPct, personStats, replyTimes } from "../../src/lib/stats";
import { fmtDuration, maskName } from "../../src/lib/format";
import type { ExportData, Msg, Thread } from "../../src/lib/types";

const MIN = 60000;
const H = 3600000;
const T0 = new Date(2025, 0, 6, 10, 0, 0).getTime(); // local time

function msg(ts: number, fromOwner: boolean, kind: Msg["kind"] = "text"): Msg {
  return { ts, fromOwner, sender: fromOwner ? "Me" : "Riya", kind, text: kind === "text" ? "hi" : undefined };
}
function thread(messages: Msg[], id = "riya", participants = ["Riya"]): Thread {
  return { id, title: participants.join(", "), participants, isGroup: participants.length > 1, messages };
}
function emptyData(): ExportData {
  return {
    owner: { name: "Me" },
    range: { first: T0, last: T0 + 400 * 86400000 },
    threads: [],
    likes: [],
    comments: [],
    saved: [],
    followers: [],
    following: [],
    unfollowedRecently: [],
    pendingRequests: [],
    closeFriends: [],
    topics: [],
    advertisers: [],
    viewed: { ads: [], posts: [], videos: [] },
    searches: [],
    own: { posts: [], reels: [], stories: [] },
    missing: [],
  };
}

describe("computations", () => {
  it("median", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBeNaN();
  });

  it("likesPerDay uses first-to-last span, min 1 day", () => {
    expect(likesPerDay([{ ts: T0 }, { ts: T0 + 1000 }])).toBe(2);
    expect(likesPerDay(Array.from({ length: 11 }, (_, i) => ({ ts: T0 + i * 86400000 })))).toBeCloseTo(1.1);
    expect(likesPerDay([])).toBe(0);
  });

  it("reply median is exactly 3 minutes and ignores a 13-hour gap", () => {
    const m: Msg[] = [];
    let t = T0;
    for (let i = 0; i < 5; i++) {
      m.push(msg(t, false));
      t += 3 * MIN;
      m.push(msg(t, true)); // my reply: 3 min
      t += 10 * MIN;
    }
    m.push(msg(t + 13 * H, false)); // after 13h: their msg (not a reply)
    m.push(msg(t + 13 * H + 2 * MIN, false));
    const r = replyTimes(thread(m));
    expect(median(r.mine)).toBe(3 * MIN);
    expect(r.theirs.every((g) => g === 10 * MIN)).toBe(true);
    expect(r.theirs.length).toBe(4);
  });

  it("conversation starts after 6 hours of silence", () => {
    const t = thread([msg(T0, true), msg(T0 + MIN, false), msg(T0 + 7 * H, false), msg(T0 + 7 * H + MIN, true), msg(T0 + 20 * H, true)]);
    expect(conversationStarts(t)).toEqual({ mine: 2, theirs: 1 });
  });

  it("excludes system strings from counts", () => {
    const t = thread([msg(T0, true), msg(T0 + 1, false, "like"), msg(T0 + 2, false, "other"), msg(T0 + 3, true, "reel")]);
    const p = personStats(t);
    expect(p.total).toBe(2);
    expect(p.reelsSent).toBe(1);
  });

  it("activity by hour and night share", () => {
    const h = hourly([T0, T0 + 1, new Date(2025, 0, 6, 1, 30).getTime()]);
    expect(h[10]).toBe(2);
    expect(h[1]).toBe(1);
    expect(nightPct(h)).toBeCloseTo(33.33, 1);
  });

  it("the year grid caption stays inside the year shown", () => {
    const at = (y: number, m: number, day: number) => new Date(y, m, day, 12).getTime();
    const likes = [...Array.from({ length: 10 }, (_, i) => ({ user: "a", ts: at(2025, 1, 1 + i) })), ...Array.from({ length: 5 }, () => ({ user: "a", ts: at(2026, 5, 7) }))];
    const s = computeStats({ ...emptyData(), likes });
    expect(s.heatYear).toBe(2025);
    expect(s.busiest!.date).toBe("2026-06-07");
    expect(s.busiestInYear!.date.slice(0, 4)).toBe("2025");
  });
  it("busiest day", () => {
    const d = daily([T0, T0 + H, T0 + 86400000]);
    expect(busiestDay(d)).toEqual({ date: "2025-01-06", count: 2 });
  });

  it("notBack and fans compare lower-cased usernames", () => {
    const d = emptyData();
    d.followers = [{ user: "Riya", ts: 1 }, { user: "kabir", ts: 1 }];
    d.following = [{ user: "riya", ts: 1 }, { user: "zoya", ts: 1 }];
    expect(followGaps(d)).toEqual({ notBack: ["zoya"], fans: ["kabir"] });
  });

  it("longest streak", () => {
    const D = 86400000;
    expect(longestStreak(thread([msg(T0, true), msg(T0 + D, true), msg(T0 + 2 * D, false), msg(T0 + 5 * D, true)]))).toBe(3);
  });

  it("reply person needs 10 replies each way", () => {
    const d = emptyData();
    const few = thread([msg(T0, false), msg(T0 + MIN, true)], "a", ["A"]);
    const m: Msg[] = [];
    for (let i = 0; i < 12; i++) m.push(msg(T0 + i * 20 * MIN, false), msg(T0 + i * 20 * MIN + 2 * MIN, true));
    d.threads = [few, thread(m, "b", ["B"])];
    expect(computeStats(d).replyPerson?.name).toBe("B");
  });

  it("durations format", () => {
    expect(fmtDuration(2 * MIN)).toBe("2 min");
    expect(fmtDuration(47 * MIN)).toBe("47 min");
    expect(fmtDuration(190 * MIN)).toBe("3 h 10 min");
  });

  it("masks names", () => {
    expect(maskName("Riya Sharma")).toBe("R•••");
    expect(maskName("@riya.s")).toMatch(/^@r•+$/);
  });
});

describe("filters", () => {
  const base = () => {
    const d = emptyData();
    const y2024 = new Date(2024, 5, 1).getTime();
    const y2025 = new Date(2025, 5, 1).getTime();
    d.threads = [
      thread([msg(y2024, true), msg(y2025, false)], "riya", ["Riya"]),
      thread([msg(y2025, true)], "work", ["Boss"]),
      thread([msg(y2025, true), msg(y2025 + 1, false)], "grp", ["A", "B"]),
    ];
    d.likes = [{ user: "x", ts: y2024 }, { user: "y", ts: y2025 }];
    return d;
  };
  it("date range changes the numbers", () => {
    const d = applyFilters(base(), { from: new Date(2025, 0, 1).getTime(), to: new Date(2026, 0, 1).getTime() - 1, includeGroups: false, excluded: [] });
    expect(computeStats(d).messagesTotal).toBe(2);
    expect(d.likes.length).toBe(1);
  });
  it("group chat toggle", () => {
    expect(computeStats(applyFilters(base(), { includeGroups: false, excluded: [] })).messagesTotal).toBe(3);
    expect(computeStats(applyFilters(base(), { includeGroups: true, excluded: [] })).messagesTotal).toBe(5);
  });
  it("exclude people", () => {
    expect(computeStats(applyFilters(base(), { includeGroups: false, excluded: ["work"] })).messagesTotal).toBe(2);
  });
});

describe("personality rule order", () => {
  const base: PersonalityInput = { nightPct: 10, reelsSent: 100, likesPerDay: 5, yourMedianMs: 20 * MIN, startPct: 50, comments: 100, saved: 100, likes: 5000, messages: 5000 };
  const cases: [Partial<PersonalityInput>, string][] = [
    [{ nightPct: 31, reelsSent: 5000 }, "midnight"],
    [{ reelsSent: 2000, likesPerDay: 80 }, "reelDealer"],
    [{ likesPerDay: 50 }, "doubleTapper"],
    [{ yourMedianMs: 4 * MIN, startPct: 60 }, "instant"],
    [{ startPct: 30 }, "mainCharacter"],
    [{ comments: 1000, saved: 2000 }, "commenter"],
    [{ saved: 1000 }, "collector"],
    [{ likes: 500, messages: 1000 }, "silent"],
    [{}, "allRounder"],
  ];
  for (const [over, want] of cases) it(want, () => expect(pickType({ ...base, ...over })).toBe(want));
});
