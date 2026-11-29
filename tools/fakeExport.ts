/**
 * Fake Instagram export generator. Made-up names only, never real accounts.
 * Writes files with the real folder layout and JSON shapes, including Instagram's
 * Latin-1 mojibake encoding of UTF-8 text.
 */

export interface FakeOptions {
  messages: number;
  threads: number;
  likes: number;
  layout: "new" | "old";
  seed: number;
  /** Make a sample that tells a good story (Riya as reel partner etc.) */
  story?: boolean;
}

export interface FakeTotals {
  owner: string;
  username: string;
  messages: number; // all inbox messages incl. system strings
  threads: number;
  oneToOneThreads: number;
  likes: number;
  followers: number;
  following: number;
  notBack: number;
  advertisers: number;
  uploaded: number;
  topReelPartner: string;
  reelsToTopPartner: number;
  comments: number;
  saved: number;
}

export interface FakeExport {
  files: Map<string, string>; // path -> file text
  binary: Map<string, Uint8Array>; // fake media files that must be ignored
  totals: FakeTotals;
}

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Riya", "Arjun", "Ananya", "Kabir", "Ishita", "Rohan", "Meera", "Vihaan", "Diya", "Aditya", "Saanvi", "Karan", "Tara", "Neel", "Pooja", "Siddharth", "Aisha", "Dev", "Nisha", "Yash", "Kavya", "Rahul", "Simran", "Aryan", "Priya", "Manav", "Zoya", "Harsh", "Sneha", "Ira", "Kunal", "Myra", "Parth", "Anvi", "Om", "Tanvi", "Reyansh", "Avni", "Shaurya", "Naina"];
const LAST = ["Sharma", "Verma", "Iyer", "Nair", "Kapoor", "Mehra", "Reddy", "Gupta", "Joshi", "Desai", "Bose", "Malhotra", "Pillai", "Chopra", "Rao", "Saxena", "Menon", "Bhatt", "Kulkarni", "Sinha"];
const TEXTS = [
  "haha 😂", "kal milte hain", "भाई क्या हाल है?", "ok 👍", "send me the notes pls", "lol same", "where are you??", "🔥🔥🔥",
  "chai pe chalein? ☕", "movie tonight?", "wait what 😳", "😭😭😭", "congrats yaar 🎉", "this is so you 😂", "bro 💀",
  "call me when free", "reached home?", "kya scene hai aaj", "bahut sahi 👌", "good night 🌙", "gm ☀️", "omg yes", "noooo",
  "நன்றி 🙏", "pakka?", "on my way", "5 min", "dinner at 9?", "can't stop laughing", "ye dekh", "same energy",
  "assignment done?", "match dekha? 🏏", "biryani party this weekend 🍗", "miss you yaar", "trip plan karo", "hahahaha",
  "screenshot bhej", "sorry was busy", "kal ka plan cancel?", "ekdum mast ✨", "ok fine", "😂😂", "brb", "true",
];
const TOPICS = ["Cricket", "Street food", "Gym workouts", "Bollywood music", "Travel in the hills", "Sneakers", "Stand-up comedy", "Coding", "Indie music", "Chai", "Biryani", "Photography", "Skincare", "Memes", "Startups", "Road trips", "Anime", "Football", "Home decor", "Fitness", "Mobile games", "Street fashion", "Pets", "Desserts", "Movies"];
const AD_A = ["Urban", "Blue", "Golden", "Swift", "Bright", "Little", "Green", "Pixel", "Silver", "Happy", "Bold", "Rapid", "Royal", "Fresh", "Prime", "Quiet", "Lucky", "Sunny"];
const AD_B = ["Threads", "Kitchen", "Wheels", "Leaf", "Lane", "Bazaar", "Mart", "Studio", "Nest", "Bites", "Labs", "Loop", "Basket", "Craft", "Gear", "Brew"];
const AD_C = ["Co.", "Store", "India", "Pvt Ltd", "Online", "Club", "Hub", "& Sons", "Collective", "Express"];

/** Encode text the way Instagram does: UTF-8 bytes stored as Latin-1 chars, then \u-escaped. */
export function toMojibakeJson(value: unknown): string {
  const moj = (s: string) => Buffer.from(s, "utf8").toString("latin1");
  const walk = (v: any): any => {
    if (typeof v === "string") return moj(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return JSON.stringify(walk(value), null, 1).replace(/[\u0080-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
}

const END = Date.UTC(2026, 10, 15, 12, 0, 0);
const DAY = 86400000;

export function makeFakeExport(opt: FakeOptions): FakeExport {
  const rnd = mulberry32(opt.seed);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const files = new Map<string, string>();
  const binary = new Map<string, Uint8Array>();
  const isNew = opt.layout === "new";
  const P = {
    act: isNew ? "your_instagram_activity/" : "",
    conn: isNew ? "connections/" : "",
  };
  const put = (path: string, v: unknown) => files.set(path, toMojibakeJson(v));

  const owner = "Aarav Mehta";
  const username = "aarav.fakeuser";
  const start = Date.UTC(2018, 2, 10);
  const span = END - start;
  // hour weights: evenings heavy, some late night
  const HOUR_W = [5, 4, 3, 2, 1, 0.5, 0.3, 0.5, 1, 1.5, 2, 2.5, 3, 3, 2.5, 2.5, 3, 3.5, 4, 5, 6, 6.5, 7, 6];
  const hourSum = HOUR_W.reduce((a, b) => a + b, 0);
  const randHour = () => {
    let r = rnd() * hourSum;
    for (let h = 0; h < 24; h++) if ((r -= HOUR_W[h]) <= 0) return h;
    return 23;
  };
  // recency-biased random timestamp with realistic hour (IST-ish offset ignored)
  const randTs = (from = start, to = END) => {
    const u = Math.pow(rnd(), 0.7);
    const day = Math.floor(from / DAY + u * ((to - from) / DAY));
    return day * DAY + randHour() * 3600000 + Math.floor(rnd() * 3600000);
  };

  // people
  const people: string[] = [];
  const used = new Set<string>();
  while (people.length < Math.max(opt.threads + 10, 50)) {
    const n = `${pick(FIRST)} ${pick(LAST)}`;
    if (!used.has(n)) {
      used.add(n);
      people.push(n);
    }
  }
  if (opt.story) {
    const i = people.indexOf("Riya Sharma");
    if (i > 0) people.splice(i, 1);
    if (i !== 0) people.unshift("Riya Sharma");
  }
  const handle = (n: string, i: number) => n.toLowerCase().replace(/\s+/g, ".") + (i % 3 === 0 ? "_" + (i % 97) : "");

  // ---------- messages ----------
  const groupCount = Math.max(1, Math.round(opt.threads * 0.12));
  const oneCount = opt.threads - groupCount;
  const weights = Array.from({ length: opt.threads }, (_, i) => 1 / Math.pow(i + 1.2, 1.05));
  const wsum = weights.reduce((a, b) => a + b, 0);
  let totalMsgs = 0;
  let reelsToTop = 0;
  let topPartner = "";
  for (let ti = 0; ti < opt.threads; ti++) {
    const isGroup = ti >= oneCount;
    const target = Math.max(3, Math.round((weights[ti] / wsum) * opt.messages));
    const others = isGroup ? [people[(ti * 7) % people.length], people[(ti * 7 + 3) % people.length], people[(ti * 7 + 5) % people.length]] : [people[ti]];
    const parts = [...new Set(others)];
    const title = isGroup ? `${pick(["Goa", "College", "Flat", "Cricket", "Family"])} ${pick(["gang", "squad", "plans", "crew"])} ${ti}` : parts[0];
    const folder = (isGroup ? "group" + ti : handle(parts[0], ti).replace(/\./g, "")) + "_" + (100000000 + ti * 7919);
    const ownerReply = (opt.story && ti === 0 ? 2.5 : 3 + rnd() * 20) * 60000; // median minutes
    const theirReply = (opt.story && ti === 0 ? 9 : 4 + rnd() * 30) * 60000;
    const reelP = opt.story && ti === 0 ? 0.9 : 0.04 + rnd() * 0.22;
    const msgs: any[] = [];
    while (msgs.length < target) {
      let t = randTs(start + (ti % 5) * 60 * DAY);
      let sender = rnd() < 0.55 ? owner : pick(parts);
      const len = 2 + Math.floor(rnd() * 18);
      for (let k = 0; k < len && msgs.length < target; k++) {
        const fromOwner = sender === owner;
        const m: any = { sender_name: sender, timestamp_ms: t };
        const r = rnd();
        if (r < (fromOwner ? reelP : reelP * 0.6)) {
          m.share = { link: `https://www.instagram.com/reel/${Math.floor(rnd() * 1e12).toString(36)}/`, share_text: "" };
          m.content = `${fromOwner ? "You" : sender} sent an attachment.`;
          if (opt.story && ti === 0 && fromOwner) reelsToTop++;
        } else if (r < reelP + 0.03) {
          m.share = { link: `https://www.instagram.com/p/${Math.floor(rnd() * 1e12).toString(36)}/` };
        } else if (r < reelP + 0.05) {
          m.photos = [{ uri: "messages/inbox/" + folder + "/photos/1.jpg", creation_timestamp: Math.floor(t / 1000) }];
        } else if (r < reelP + 0.06) {
          m.audio_files = [{ uri: "messages/inbox/" + folder + "/audio/1.mp4" }];
        } else if (r < reelP + 0.08) {
          m.content = "Liked a message";
        } else {
          m.content = pick(TEXTS);
        }
        if (rnd() < 0.05) m.reactions = [{ reaction: "❤️", actor: fromOwner ? pick(parts) : owner }];
        msgs.push(m);
        // next message
        if (rnd() < 0.45) {
          t += 5000 + Math.floor(rnd() * 60000);
        } else {
          sender = fromOwner ? pick(parts) : owner;
          const med = fromOwner ? theirReply : ownerReply;
          t += Math.floor(-Math.log(1 - rnd()) * med / Math.LN2);
        }
      }
    }
    totalMsgs += msgs.length;
    if (!opt.story && ti === 0) topPartner = parts[0];
    // Instagram writes newest first and splits at 10,000 per file
    msgs.sort((a, b) => b.timestamp_ms - a.timestamp_ms);
    const chunks = Math.ceil(msgs.length / 10000);
    for (let c = 0; c < chunks; c++) {
      put(`${P.act}messages/inbox/${folder}/message_${c + 1}.json`, {
        participants: [...parts.map((name) => ({ name })), { name: owner }],
        messages: msgs.slice(c * 10000, (c + 1) * 10000),
        title,
        is_still_participant: true,
        thread_path: `inbox/${folder}`,
        magic_words: [],
      });
    }
    if (ti === 0) binary.set(`${P.act}messages/inbox/${folder}/photos/1.jpg`, new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]));
  }
  // a message request that must be ignored
  put(`${P.act}messages/message_requests/stranger_1/message_1.json`, {
    participants: [{ name: "Random Stranger" }, { name: owner }],
    messages: [{ sender_name: "Random Stranger", timestamp_ms: END - DAY, content: "hi" }],
    title: "Random Stranger",
  });
  if (opt.story) topPartner = people[0];

  // ---------- likes ----------
  const likedAccounts = Array.from({ length: 220 }, (_, i) => handle(people[i % people.length], i + 1000) + (i >= people.length ? "_" + i : ""));
  const likeW = likedAccounts.map((_, i) => 1 / Math.pow(i + 1, 0.9));
  const likeWs = likeW.reduce((a, b) => a + b, 0);
  const pickLiked = () => {
    let r = rnd() * likeWs;
    for (let i = 0; i < likeW.length; i++) if ((r -= likeW[i]) <= 0) return likedAccounts[i];
    return likedAccounts[0];
  };
  const likes = Array.from({ length: opt.likes }, () => {
    const user = pickLiked();
    const ts = Math.floor(randTs() / 1000);
    const href = `https://www.instagram.com/p/${Math.floor(rnd() * 1e12).toString(36)}/`;
    return isNew
      ? { timestamp: ts, label_values: [{ label: "URL", value: href, href }, { label: "Owner", value: user }] }
      : { title: user, string_list_data: [{ href, value: "👍", timestamp: ts }] };
  });
  put(`${P.act}likes/liked_posts.json`, { likes_media_likes: likes });
  put(`${P.act}likes/liked_comments.json`, { likes_comment_likes: likes.slice(0, 50) });

  // ---------- comments ----------
  const nComments = Math.round(opt.likes * 0.027) + 5;
  const comments = Array.from({ length: nComments }, () => ({
    media_list_data: [{ uri: "" }],
    string_map_data: {
      Comment: { value: pick(TEXTS) },
      "Media Owner": { value: pickLiked() },
      Time: { timestamp: Math.floor(randTs() / 1000) },
    },
  }));
  if (isNew) {
    put(`${P.act}comments/post_comments_1.json`, comments.slice(0, Math.ceil(nComments * 0.8)));
    put(`${P.act}comments/reels_comments.json`, { comments_reels_comments: comments.slice(Math.ceil(nComments * 0.8)) });
  } else {
    put(`comments/post_comments.json`, { comments_media_comments: comments });
  }

  // ---------- saved ----------
  const nSaved = Math.round(opt.likes * 0.047) + 3;
  put(`${P.act}saved/saved_posts.json`, {
    saved_saved_media: Array.from({ length: nSaved }, () => ({
      title: pickLiked(),
      string_map_data: { "Saved on": { href: "https://www.instagram.com/p/x/", timestamp: Math.floor(randTs() / 1000) } },
    })),
  });

  // ---------- followers / following ----------
  const scale = Math.max(1, opt.likes / 23418);
  const nFollowers = Math.max(20, Math.round(842 * Math.min(scale, 1) * (opt.likes < 2000 ? 0.1 : 1)));
  const nFollowing = Math.max(15, Math.round(nFollowers * 0.73));
  const pool = Array.from({ length: nFollowers + nFollowing }, (_, i) => handle(people[i % people.length], i) + "_" + i);
  const followers = pool.slice(0, nFollowers);
  const notBackSet = pool.slice(nFollowers, nFollowers + Math.round(nFollowing * 0.14));
  const following = [...followers.slice(0, nFollowing - notBackSet.length), ...notBackSet];
  const fItem = (u: string, useTitle: boolean) =>
    useTitle
      ? { title: u, string_list_data: [{ href: `https://www.instagram.com/_u/${u}`, timestamp: Math.floor(randTs() / 1000) }] }
      : { title: "", media_list_data: [], string_list_data: [{ href: `https://www.instagram.com/${u}`, value: u, timestamp: Math.floor(randTs() / 1000) }] };
  put(`${P.conn}followers_and_following/followers_1.json`, followers.map((u) => fItem(u, isNew)));
  put(`${P.conn}followers_and_following/following.json`, { relationships_following: following.map((u) => fItem(u, isNew)) });
  put(`${P.conn}followers_and_following/recently_unfollowed_profiles.json`, { relationships_unfollowed_users: pool.slice(-6).map((u) => fItem(u, false)) });
  put(`${P.conn}followers_and_following/pending_follow_requests.json`, { relationships_follow_requests_sent: pool.slice(-9, -6).map((u) => fItem(u, false)) });
  put(`${P.conn}followers_and_following/close_friends.json`, { relationships_close_friends: followers.slice(0, 12).map((u) => fItem(u, false)) });

  // ---------- ads ----------
  const nAds = opt.likes < 2000 ? 24 : 312;
  const adNames = new Set<string>();
  while (adNames.size < nAds) adNames.add(`${pick(AD_A)} ${pick(AD_B)} ${pick(AD_C)}`);
  const ads = [...adNames].map((n, i) => ({
    advertiser_name: n,
    has_data_file_custom_audience: i % 3 === 0,
    has_remarketing_custom_audience: i % 2 === 0,
    has_in_person_store_visit: i % 11 === 0,
  }));
  put(`ads_information/instagram_ads_and_businesses/advertisers_using_your_activity_or_information.json`, { ig_custom_audiences_all_types: ads });
  const recent = (key: string, n: number) => ({
    [key]: Array.from({ length: n }, () => ({
      string_map_data: { Author: { value: pickLiked() }, Time: { timestamp: Math.floor((END - rnd() * 9 * DAY) / 1000) } },
    })),
  });
  const adsDir = isNew ? "ads_information/ads_and_topics/" : "ads_and_topics/";
  put(`${adsDir}ads_viewed.json`, recent("impressions_history_ads_seen", 180));
  put(`${adsDir}posts_viewed.json`, recent("impressions_history_posts_seen", 900));
  put(`${adsDir}videos_watched.json`, recent("impressions_history_videos_watched", 640));
  if (isNew) {
    put(`preferences/your_topics/recommended_topics.json`, { topics_your_topics: TOPICS.map((t) => ({ string_map_data: { Name: { value: t } } })) });
  } else {
    put(`your_topics/your_topics.json`, { topics_value: TOPICS.slice(0, 15).map((t) => ({ value: t })) });
  }

  // ---------- searches ----------
  const searchFiles: [string, string, () => string][] = [
    ["account_searches.json", "searches_user", () => pickLiked()],
    ["word_or_phrase_searches.json", "searches_keyword", () => pick(["biryani near me", "gym motivation", "goa trip", "ipl highlights", "chai recipes"])],
    ["tag_searches.json", "searches_hashtag", () => pick(["#streetfood", "#cricket", "#mumbai", "#travel"])],
  ];
  for (const [file, key, gen] of searchFiles) {
    put(`logged_information/recent_searches/${file}`, {
      [key]: Array.from({ length: 25 }, () => ({ string_map_data: { Search: { value: gen() }, Time: { timestamp: Math.floor(randTs(END - 120 * DAY) / 1000) } } })),
    });
  }

  // ---------- own content ----------
  put(`${P.act}content/posts_1.json`, Array.from({ length: 140 }, () => ({ media: [{ uri: "media/posts/a.jpg", creation_timestamp: Math.floor(randTs() / 1000), title: "" }] })));
  put(`${P.act}content/reels.json`, { ig_reels_media: Array.from({ length: 35 }, () => ({ media: [{ uri: "media/reels/a.mp4", creation_timestamp: Math.floor(randTs(Date.UTC(2021, 0, 1)) / 1000) }] })) });
  put(`${P.act}content/stories.json`, { ig_stories: Array.from({ length: 600 }, () => ({ uri: "media/stories/a.jpg", creation_timestamp: Math.floor(randTs() / 1000) })) });
  binary.set("media/posts/a.jpg", new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9, 9]));

  // ---------- profile ----------
  put(`personal_information/personal_information/personal_information.json`, {
    profile_user: [{ string_map_data: { Username: { value: username }, Name: { value: owner }, "Date of birth": { value: "" } } }],
  });
  put(`security_and_login_information/login_and_profile_creation/signup_information.json`, {
    account_history_registration_info: [{ string_map_data: { Username: { value: username }, Time: { timestamp: Math.floor(Date.UTC(2017, 5, 14) / 1000) } } }],
  });

  return {
    files,
    binary,
    totals: {
      owner,
      username,
      messages: totalMsgs,
      threads: opt.threads,
      oneToOneThreads: oneCount,
      likes: opt.likes,
      followers: followers.length,
      following: following.length,
      notBack: notBackSet.length,
      advertisers: ads.length,
      uploaded: ads.filter((a) => a.has_data_file_custom_audience).length,
      topReelPartner: topPartner,
      reelsToTopPartner: reelsToTop,
      comments: nComments,
      saved: nSaved,
    },
  };
}

export function makeHtmlExport(): Map<string, string> {
  const m = new Map<string, string>();
  m.set("messages/inbox/riya_1/message_1.html", "<html><body>Riya</body></html>");
  m.set("likes/liked_posts.html", "<html><body>likes</body></html>");
  m.set("index.html", "<html><body>Your information</body></html>");
  return m;
}
