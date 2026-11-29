import { fixMetaText } from "../../lib/fixMetaText";
import type { AuthorTs, DataGroup, ExportData, Search, UserTs } from "../../lib/types";
import type { FileKind } from "../matchers";
import { extractTs, extractUser, firstArray, smdValue, toMs, vecValues } from "./common";
import { addMessageFile, detectOwner, finaliseThreads, type RawThread } from "./messages";

function userTsList(json: unknown, keys: string[]): UserTs[] {
  const out: UserTs[] = [];
  for (const item of firstArray(json, keys)) {
    const user = extractUser(item);
    const ts = extractTs(item);
    if (user) out.push({ user, ts: ts ?? 0 });
  }
  return out;
}

/** Likes and saves count even when the file doesn't say whose post it was (user is then ""). */
function actionList(json: unknown, keys: string[]): UserTs[] {
  const out: UserTs[] = [];
  for (const item of firstArray(json, keys)) {
    const ts = extractTs(item);
    if (ts) out.push({ user: extractUser(item) ?? "", ts });
  }
  return out;
}

function authorTsList(json: unknown, keys: string[]): AuthorTs[] {
  const out: AuthorTs[] = [];
  for (const item of firstArray(json, keys)) {
    const author = smdValue(item, "Author") ?? extractUser(item) ?? "Unknown";
    const ts = extractTs(item);
    if (ts) out.push({ author, ts });
  }
  return out;
}

function contentTimes(json: unknown): number[] {
  const out: number[] = [];
  for (const item of firstArray(json, ["ig_reels_media", "ig_stories", "ig_posts"])) {
    const t = toMs(item?.creation_timestamp) ?? toMs(item?.media?.[0]?.creation_timestamp) ?? extractTs(item);
    if (t) out.push(t);
  }
  return out;
}

function deepFindTime(json: any, depth = 0): number | undefined {
  if (!json || typeof json !== "object" || depth > 6) return undefined;
  if (json.Time?.timestamp) return toMs(json.Time.timestamp);
  if (json.label === "Time") return toMs(json.timestamp ?? json.value);
  for (const v of Object.values(json)) {
    const t = deepFindTime(v, depth + 1);
    if (t) return t;
  }
  return undefined;
}

export class ExportBuilder {
  threads = new Map<string, RawThread>();
  likes: UserTs[] = [];
  likedComments: UserTs[] = [];
  comments: ExportData["comments"] = [];
  saved: UserTs[] = [];
  followers: UserTs[] = [];
  following: UserTs[] = [];
  unfollowed: UserTs[] = [];
  pending: UserTs[] = [];
  closeFriends: string[] = [];
  topics: string[] = [];
  advertisers: ExportData["advertisers"] = [];
  viewed: ExportData["viewed"] = { ads: [], posts: [], videos: [] };
  searches: Search[] = [];
  own: ExportData["own"] = { posts: [], reels: [], stories: [] };
  profile: { name?: string; username?: string } = {};
  signup?: number;
  seen = new Set<DataGroup>();
  messageCount = 0;

  add(kind: FileKind, json: unknown, threadId?: string) {
    switch (kind) {
      case "message":
        this.seen.add("messages");
        this.messageCount += addMessageFile(this.threads, threadId ?? "thread", json);
        break;
      case "messageRequest":
        break; // ignored by default
      case "likedPosts":
        this.seen.add("likes");
        this.likes.push(...actionList(json, ["likes_media_likes"]));
        break;
      case "likedComments":
        this.likedComments.push(...actionList(json, ["likes_comment_likes"]));
        break;
      case "comments":
        this.seen.add("comments");
        for (const item of firstArray(json, ["comments_media_comments", "comments_reels_comments"])) {
          const ts = extractTs(item);
          if (!ts) continue;
          this.comments.push({ text: smdValue(item, "Comment") ?? "", owner: smdValue(item, "Media Owner"), ts });
        }
        break;
      case "saved":
        this.seen.add("saved");
        this.saved.push(...actionList(json, ["saved_saved_media"]));
        break;
      case "followers":
        this.seen.add("followers");
        this.followers.push(...userTsList(json, ["relationships_followers"]));
        break;
      case "following":
        this.seen.add("following");
        this.following.push(...userTsList(json, ["relationships_following"]));
        break;
      case "unfollowed":
        this.unfollowed.push(...userTsList(json, ["relationships_unfollowed_users"]));
        break;
      case "pending":
        this.pending.push(...userTsList(json, ["relationships_follow_requests_sent"]));
        break;
      case "closeFriends":
        this.closeFriends.push(...userTsList(json, ["relationships_close_friends"]).map((u) => u.user));
        break;
      case "topics":
        this.seen.add("topics");
        for (const item of firstArray(json, ["topics_your_topics", "topics_value"])) {
          const v = typeof item === "string" ? fixMetaText(item) : smdValue(item, "Name") ?? (item?.value ? fixMetaText(item.value) : undefined);
          if (v && !this.topics.includes(v)) this.topics.push(v);
        }
        for (const v of vecValues(json)) if (!this.topics.includes(v)) this.topics.push(v);
        break;
      case "advertisers":
        this.seen.add("advertisers");
        for (const a of firstArray(json, ["ig_custom_audiences_all_types"])) {
          if (!a?.advertiser_name) continue;
          this.advertisers.push({
            name: fixMetaText(String(a.advertiser_name)),
            uploadedList: !!a.has_data_file_custom_audience,
            remarketing: !!a.has_remarketing_custom_audience,
            storeVisit: !!a.has_in_person_store_visit,
          });
        }
        for (const name of vecValues(json)) {
          if (!this.advertisers.some((a) => a.name === name)) this.advertisers.push({ name, uploadedList: false, remarketing: false, storeVisit: false });
        }
        break;
      case "adsViewed":
        this.seen.add("viewed");
        this.viewed.ads.push(...authorTsList(json, ["impressions_history_ads_seen"]));
        break;
      case "postsViewed":
        this.seen.add("viewed");
        this.viewed.posts.push(...authorTsList(json, ["impressions_history_posts_seen"]));
        break;
      case "videosWatched":
        this.seen.add("viewed");
        this.viewed.videos.push(...authorTsList(json, ["impressions_history_videos_watched"]));
        break;
      case "searchAccount":
      case "searchWord":
      case "searchTag": {
        this.seen.add("searches");
        const k = kind === "searchAccount" ? "account" : kind === "searchWord" ? "word" : "tag";
        for (const item of firstArray(json, ["searches_user", "searches_keyword", "searches_hashtag"])) {
          const value = smdValue(item, "Search") ?? extractUser(item);
          const ts = extractTs(item);
          if (value && ts) this.searches.push({ kind: k, value, ts });
        }
        break;
      }
      case "ownPosts":
        this.seen.add("content");
        this.own.posts.push(...contentTimes(json));
        break;
      case "ownReels":
        this.seen.add("content");
        this.own.reels.push(...contentTimes(json));
        break;
      case "ownStories":
        this.seen.add("content");
        this.own.stories.push(...contentTimes(json));
        break;
      case "profile": {
        this.seen.add("profile");
        const pu = firstArray(json, ["profile_user"])[0] ?? (json as any)?.profile_user;
        if (pu) {
          this.profile.name = smdValue(pu, "Name") ?? this.profile.name;
          this.profile.username = smdValue(pu, "Username") ?? this.profile.username;
        }
        break;
      }
      case "signup":
        this.signup = deepFindTime(json) ?? this.signup;
        break;
    }
  }

  get peopleCount() {
    return this.threads.size + this.followers.length;
  }

  finish(): ExportData {
    const raw = [...this.threads.values()];
    const ownerName = detectOwner(raw, this.profile.name) ?? this.profile.name ?? "You";
    const threads = finaliseThreads(raw, ownerName);
    const dedupe = (l: UserTs[]) => {
      const m = new Map<string, UserTs>();
      for (const u of l) if (!m.has(u.user.toLowerCase())) m.set(u.user.toLowerCase(), u);
      return [...m.values()];
    };
    let first = Infinity;
    let last = -Infinity;
    const see = (t: number) => {
      if (t > 0) {
        if (t < first) first = t;
        if (t > last) last = t;
      }
    };
    for (const t of threads) for (const m of t.messages) see(m.ts);
    for (const l of [this.likes, this.saved, this.followers, this.following]) for (const x of l) see(x.ts);
    for (const c of this.comments) see(c.ts);
    for (const s of this.searches) see(s.ts);
    for (const l of [this.own.posts, this.own.reels, this.own.stories]) for (const t of l) see(t);
    if (!isFinite(first)) first = last = Date.now();
    const has: Record<DataGroup, boolean> = {
      messages: threads.length > 0,
      likes: this.likes.length > 0,
      comments: this.comments.length > 0,
      saved: this.saved.length > 0,
      followers: this.followers.length > 0,
      following: this.following.length > 0,
      topics: this.topics.length > 0,
      advertisers: this.advertisers.length > 0,
      viewed: this.viewed.ads.length + this.viewed.posts.length + this.viewed.videos.length > 0,
      searches: this.searches.length > 0,
      content: this.own.posts.length + this.own.reels.length + this.own.stories.length > 0,
      profile: !!this.profile.name || !!this.profile.username,
    };
    return {
      owner: { name: ownerName, username: this.profile.username },
      range: { first, last },
      threads,
      likes: this.likes.filter((l) => l.ts > 0),
      comments: this.comments,
      saved: this.saved.filter((l) => l.ts > 0),
      followers: dedupe(this.followers),
      following: dedupe(this.following),
      unfollowedRecently: this.unfollowed,
      pendingRequests: this.pending,
      closeFriends: this.closeFriends,
      topics: this.topics,
      advertisers: this.advertisers,
      viewed: this.viewed,
      searches: this.searches,
      own: this.own,
      accountCreated: this.signup ?? first,
      missing: (Object.keys(has) as DataGroup[]).filter((g) => !has[g]),
    };
  }
}
