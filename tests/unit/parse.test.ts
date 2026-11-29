import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { fixMetaText } from "../../src/lib/fixMetaText";
import { matchPath } from "../../src/worker/matchers";
import { collectEntries } from "../../src/worker/readZip";
import { parseEntries, ParseError } from "../../src/worker/parseEntries";
import { classify, detectOwner } from "../../src/worker/parsers/messages";
import { ExportBuilder } from "../../src/worker/parsers/build";
import { toMs, extractUser } from "../../src/worker/parsers/common";
import { computeStats, followGaps } from "../../src/lib/stats";

const FX = "tests/fixtures";
const totals = JSON.parse(readFileSync(join(FX, "totals.json"), "utf8"));
const moj = (s: string) => Buffer.from(s, "utf8").toString("latin1");

async function parseZips(...names: string[]) {
  const items = names.map((n) => ({ path: n, file: new Blob([readFileSync(join(FX, n))]) }));
  const col = await collectEntries(items);
  return parseEntries(col.entries, col.htmlCount);
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
}

describe("fixMetaText", () => {
  it("fixes emoji", () => expect(fixMetaText(moj("haha 😂"))).toBe("haha 😂"));
  it("fixes Hindi", () => expect(fixMetaText(moj("भाई क्या हाल है"))).toBe("भाई क्या हाल है"));
  it("fixes Tamil", () => expect(fixMetaText(moj("நன்றி"))).toBe("நன்றி"));
  it("leaves ASCII alone", () => expect(fixMetaText("hello there")).toBe("hello there"));
  it("leaves already-correct text alone", () => expect(fixMetaText("café 😂")).toBe("café 😂"));
  it("leaves chars above 255 alone", () => expect(fixMetaText("ok ✓ ðŸ")).toBe("ok ✓ ðŸ"));
  it("keeps genuine Latin-1 that isn't valid UTF-8", () => expect(fixMetaText("café")).toBe("café"));
});

describe("matchers", () => {
  it("matches new layout", () => {
    expect(matchPath("your_instagram_activity/messages/inbox/riya_123/message_1.json")).toEqual({ kind: "message", threadId: "riya_123" });
    expect(matchPath("connections/followers_and_following/followers_1.json")?.kind).toBe("followers");
    expect(matchPath("your_instagram_activity/likes/liked_posts.json")?.kind).toBe("likedPosts");
  });
  it("matches old layout", () => {
    expect(matchPath("messages/inbox/riya_123/message_2.json")?.kind).toBe("message");
    expect(matchPath("followers_and_following/followers.json")?.kind).toBe("followers");
    expect(matchPath("your_topics/your_topics.json")?.kind).toBe("topics");
  });
  it("matches nested extra folders and Windows paths", () => {
    expect(matchPath("instagram-aarav-2026/your_instagram_activity/likes/liked_posts.json")?.kind).toBe("likedPosts");
    expect(matchPath("export\\followers_and_following\\following.json")?.kind).toBe("following");
  });
  it("ignores media and unknown files", () => {
    expect(matchPath("media/posts/a.jpg")).toBeNull();
    expect(matchPath("random/other.json")).toBeNull();
    expect(matchPath("messages/message_requests/x/message_1.json")?.kind).toBe("messageRequest");
  });
});

describe("parser helpers", () => {
  it("normalises seconds and milliseconds", () => {
    expect(toMs(1700000000)).toBe(1700000000000);
    expect(toMs(1700000000000)).toBe(1700000000000);
    expect(toMs(0)).toBeUndefined();
  });
  it("reads both username shapes", () => {
    expect(extractUser({ string_list_data: [{ value: "riya.s", timestamp: 1 }] })).toBe("riya.s");
    expect(extractUser({ title: "riya.s", string_list_data: [{ href: "x", timestamp: 1 }] })).toBe("riya.s");
    expect(extractUser({ string_list_data: [{ href: "https://www.instagram.com/_u/kabir.n", timestamp: 1 }] })).toBe("kabir.n");
    expect(extractUser({ label_values: [{ label: "Owner", value: "zoya" }] })).toBe("zoya");
  });
  it("classifies message kinds", () => {
    expect(classify({ share: { link: "https://www.instagram.com/reel/abc/" } }).kind).toBe("reel");
    expect(classify({ share: { link: "https://www.instagram.com/p/abc/" } }).kind).toBe("post");
    expect(classify({ share: { link: "https://example.com" } }).kind).toBe("link");
    expect(classify({ photos: [{}] }).kind).toBe("photo");
    expect(classify({ videos: [{}] }).kind).toBe("video");
    expect(classify({ audio_files: [{}] }).kind).toBe("voice");
    expect(classify({ content: "Liked a message" }).kind).toBe("like");
    expect(classify({ content: "Riya left the group." }).kind).toBe("other");
    expect(classify({ content: moj("hi 😂") })).toEqual({ kind: "text", text: "hi 😂" });
  });
  it("detects the owner by thread count, ties prefer profile name", () => {
    const th = (p: string[]) => ({ id: p.join(), title: "", participants: p, messages: [] });
    expect(detectOwner([th(["Me", "A"]), th(["Me", "B"]), th(["A", "B"])])).toBe("Me");
    expect(detectOwner([th(["X", "Y"])], "Y")).toBe("Y");
  });
  it("handles missing fields and empty arrays without crashing", () => {
    const b = new ExportBuilder();
    b.add("likedPosts", { likes_media_likes: [] });
    b.add("followers", [{}, { string_list_data: [] }]);
    b.add("message", { participants: [{ name: "A" }], messages: [{}, { sender_name: "A" }] }, "t1");
    b.add("comments", { comments_media_comments: [{ string_map_data: {} }] });
    b.add("advertisers", {});
    const d = b.finish();
    expect(d.likes).toEqual([]);
    expect(d.threads).toEqual([]);
    expect(d.missing).toContain("advertisers");
  });
  it("merges a thread split across several files", () => {
    const b = new ExportBuilder();
    const p = [{ name: "Me" }, { name: "A" }];
    b.add("message", { participants: p, messages: [{ sender_name: "A", timestamp_ms: 2000000000000, content: "b" }] }, "t");
    b.add("message", { participants: p, messages: [{ sender_name: "Me", timestamp_ms: 1900000000000, content: "a" }] }, "t");
    b.add("message", { participants: [{ name: "Me" }, { name: "B" }], messages: [{ sender_name: "B", timestamp_ms: 1900000000000, content: "x" }] }, "u");
    const d = b.finish();
    const t = d.threads.find((x) => x.id === "t")!;
    expect(t.messages.map((m) => m.text)).toEqual(["a", "b"]);
    expect(t.messages[0].fromOwner).toBe(true);
    expect(d.owner.name).toBe("Me");
  });
});

describe("fixture exports", () => {
  it("parses the new layout with correct totals", async () => {
    const d = await parseZips("new-layout.zip");
    const t = totals.new;
    expect(d.owner.name).toBe(t.owner);
    expect(d.owner.username).toBe(t.username);
    expect(d.threads.length).toBe(t.threads);
    expect(d.threads.reduce((a, x) => a + x.messages.length, 0)).toBe(t.messages);
    expect(d.likes.length).toBe(t.likes);
    expect(d.followers.length).toBe(t.followers);
    expect(d.following.length).toBe(t.following);
    expect(followGaps(d).notBack.length).toBe(t.notBack);
    expect(d.advertisers.length).toBe(t.advertisers);
    expect(d.comments.length).toBe(t.comments);
    expect(d.saved.length).toBe(t.saved);
    expect(d.topics.length).toBeGreaterThan(10);
    expect(d.missing).toEqual([]);
    // mojibake fixed
    const texts = d.threads.flatMap((x) => x.messages.map((m) => m.text ?? ""));
    expect(texts.some((s) => s.includes("😂"))).toBe(true);
    expect(texts.some((s) => s.includes("ð"))).toBe(false);
  });
  it("parses a 2-part split export identically", async () => {
    const a = await parseZips("new-layout.zip");
    const b = await parseZips("split-part1.zip", "split-part2.zip");
    expect(computeStats(b).messagesTotal).toBe(computeStats(a).messagesTotal);
    expect(b.likes.length).toBe(a.likes.length);
    expect(b.followers.length).toBe(a.followers.length);
  });
  it("parses the old layout", async () => {
    const d = await parseZips("old-layout.zip");
    const t = totals.old;
    expect(d.owner.name).toBe(t.owner);
    expect(d.likes.length).toBe(t.likes);
    expect(d.followers.length).toBe(t.followers);
    expect(followGaps(d).notBack.length).toBe(t.notBack);
    expect(d.topics.length).toBe(15);
  });
  it("parses an unzipped folder", async () => {
    const root = join(FX, "unzipped-folder");
    const items = walk(root).map((f) => ({ path: relative(root, f), file: new Blob([readFileSync(f)]) }));
    const col = await collectEntries(items);
    const d = await parseEntries(col.entries, col.htmlCount);
    expect(d.likes.length).toBe(totals.new.likes);
  });
  it("flags HTML-only exports", async () => {
    await expect(parseZips("html-only.zip")).rejects.toMatchObject({ code: "html" });
  });
  it("flags non-Instagram zips", async () => {
    await expect(parseZips("not-instagram.zip")).rejects.toBeInstanceOf(ParseError);
  });
  it("throws a friendly error for corrupted zips", async () => {
    await expect(parseZips("corrupted.zip")).rejects.toThrow(/Could not open/);
  });
});

describe("newer label_values layout", () => {
  const owner = (u: string) => ({ title: "Owner", dict: [{ title: "", dict: [{ label: "URL", value: "" }, { label: "Name", value: "Some One" }, { label: "Username", value: u }] }] });
  const item = (u: string) => ({ timestamp: 1750000000, media: [], label_values: [{ label: "URL", value: "https://www.instagram.com/p/ABC/", href: "https://www.instagram.com/p/ABC/" }, owner(u)], fbid: "1" });
  it("reads the nested owner for likes, saves, comments and viewed videos", () => {
    const b = new ExportBuilder();
    b.add("likedPosts", [item("some.one")]);
    b.add("saved", [item("saver")]);
    b.add("videosWatched", [item("creator")]);
    b.add("comments", [{ timestamp: 1750000000, label_values: [{ label: "Comment", value: "hi" }, owner("poster")] }]);
    const d = b.finish();
    expect(d.likes).toEqual([{ user: "some.one", ts: 1750000000000 }]);
    expect(d.saved[0].user).toBe("saver");
    expect(d.viewed.videos[0].author).toBe("creator");
    expect(d.comments[0]).toMatchObject({ text: "hi", owner: "poster" });
  });
  it("still counts a like when the owner is missing", () => {
    const b = new ExportBuilder();
    b.add("likedPosts", [{ timestamp: 1750000000, label_values: [{ label: "URL", value: "https://www.instagram.com/p/ABC/" }] }]);
    const d = b.finish();
    expect(d.likes).toHaveLength(1);
    expect(computeStats(d).topLiked).toEqual([]);
  });
  it("reads advertisers and topics from vec lists", () => {
    const b = new ExportBuilder();
    b.add("advertisers", [{ label_values: [{ label: "Advertisers", vec: [{ value: "Acme" }, { value: "Beta" }] }] }]);
    b.add("topics", { label_values: [{ label: "Topics", vec: [{ value: "Cricket" }] }] });
    const d = b.finish();
    expect(d.advertisers.map((a) => a.name)).toEqual(["Acme", "Beta"]);
    expect(d.topics).toEqual(["Cricket"]);
  });
  it("matches media/ as well as content/", () => {
    expect(matchPath("your_instagram_activity/media/posts_1.json")?.kind).toBe("ownPosts");
    expect(matchPath("your_instagram_activity/media/stories.json")?.kind).toBe("ownStories");
  });
});
