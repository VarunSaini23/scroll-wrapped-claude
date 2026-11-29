export type FileKind =
  | "message"
  | "messageRequest"
  | "likedPosts"
  | "likedComments"
  | "comments"
  | "saved"
  | "followers"
  | "following"
  | "unfollowed"
  | "pending"
  | "closeFriends"
  | "topics"
  | "advertisers"
  | "adsViewed"
  | "postsViewed"
  | "videosWatched"
  | "searchAccount"
  | "searchWord"
  | "searchTag"
  | "ownPosts"
  | "ownReels"
  | "ownStories"
  | "profile"
  | "signup";

/** Patterns match the END of a normalised path (forward slashes, lower-case). */
const PATTERNS: [FileKind, RegExp][] = [
  ["message", /(^|\/)messages\/inbox\/([^/]+)\/message_\d+\.json$/],
  ["messageRequest", /(^|\/)messages\/message_requests\/([^/]+)\/message_\d+\.json$/],
  ["likedPosts", /(^|\/)likes\/liked_posts\.json$/],
  ["likedComments", /(^|\/)likes\/liked_comments\.json$/],
  ["comments", /(^|\/)comments\/(post_comments(_\d+)?|reels_comments)\.json$/],
  ["saved", /(^|\/)saved\/saved_posts\.json$/],
  ["followers", /(^|\/)followers_and_following\/followers(_\d+)?\.json$/],
  ["following", /(^|\/)followers_and_following\/following\.json$/],
  ["unfollowed", /(^|\/)followers_and_following\/recently_unfollowed_(profiles|accounts)\.json$/],
  ["pending", /(^|\/)followers_and_following\/pending_follow_requests\.json$/],
  ["closeFriends", /(^|\/)followers_and_following\/close_friends\.json$/],
  ["topics", /(^|\/)(preferences\/your_topics\/recommended_topics|your_topics\/your_topics)\.json$/],
  ["advertisers", /(^|\/)advertisers_using_your_activity_or_information\.json$/],
  ["adsViewed", /(^|\/)ads_viewed\.json$/],
  ["postsViewed", /(^|\/)posts_viewed\.json$/],
  ["videosWatched", /(^|\/)videos_watched\.json$/],
  ["searchAccount", /(^|\/)(account|profile)_searches\.json$/],
  ["searchWord", /(^|\/)word_or_phrase_searches\.json$/],
  ["searchTag", /(^|\/)tag_searches\.json$/],
  ["ownPosts", /(^|\/)(content|media)\/posts(_\d+)?\.json$/],
  ["ownReels", /(^|\/)(content|media)\/reels\.json$/],
  ["ownStories", /(^|\/)(content|media)\/stories\.json$/],
  ["profile", /(^|\/)personal_information\/personal_information\.json$/],
  ["signup", /(^|\/)(signup_information|signup_details)\.json$/],
];

export function normalisePath(p: string): string {
  return p.replace(/\\/g, "/").toLowerCase();
}

export interface Match {
  kind: FileKind;
  threadId?: string;
}

export function matchPath(path: string): Match | null {
  const p = normalisePath(path);
  if (!p.endsWith(".json")) return null;
  for (const [kind, re] of PATTERNS) {
    const m = re.exec(p);
    if (m) {
      if (kind === "message" || kind === "messageRequest") {
        // keep original-case folder name as thread id
        const parts = path.replace(/\\/g, "/").split("/");
        return { kind, threadId: parts[parts.length - 2] };
      }
      return { kind };
    }
  }
  return null;
}
