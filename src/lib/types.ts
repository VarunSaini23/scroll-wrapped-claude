export type Ts = number; // milliseconds since epoch, always

export type MsgKind = "text" | "reel" | "post" | "photo" | "video" | "voice" | "link" | "like" | "other";

export interface Msg {
  ts: Ts;
  fromOwner: boolean;
  sender: string;
  kind: MsgKind;
  text?: string;
  link?: string;
}

export interface Thread {
  id: string;
  title: string;
  participants: string[];
  isGroup: boolean;
  messages: Msg[];
}

export interface UserTs {
  user: string;
  ts: Ts;
}

export interface Advertiser {
  name: string;
  uploadedList: boolean;
  remarketing: boolean;
  storeVisit: boolean;
}

export interface AuthorTs {
  author: string;
  ts: Ts;
}

export interface Search {
  kind: "account" | "word" | "tag";
  value: string;
  ts: Ts;
}

export type DataGroup =
  | "messages"
  | "likes"
  | "comments"
  | "saved"
  | "followers"
  | "following"
  | "topics"
  | "advertisers"
  | "viewed"
  | "searches"
  | "content"
  | "profile";

export const ALL_GROUPS: DataGroup[] = [
  "messages",
  "likes",
  "comments",
  "saved",
  "followers",
  "following",
  "topics",
  "advertisers",
  "viewed",
  "searches",
  "content",
  "profile",
];

export interface ExportData {
  owner: { name: string; username?: string };
  range: { first: Ts; last: Ts };
  threads: Thread[];
  likes: UserTs[];
  comments: { owner?: string; text: string; ts: Ts }[];
  saved: UserTs[];
  followers: UserTs[];
  following: UserTs[];
  unfollowedRecently: UserTs[];
  pendingRequests: UserTs[];
  closeFriends: string[];
  topics: string[];
  advertisers: Advertiser[];
  viewed: { ads: AuthorTs[]; posts: AuthorTs[]; videos: AuthorTs[] };
  searches: Search[];
  own: { posts: Ts[]; reels: Ts[]; stories: Ts[] };
  accountCreated?: Ts;
  missing: DataGroup[];
}

export interface Progress {
  phase: "opening" | "reading" | "messages" | "likes" | "follows" | "finishing";
  filesDone: number;
  filesTotal: number;
  messagesSoFar: number;
  likesSoFar: number;
  peopleSoFar: number;
}
