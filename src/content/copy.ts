import type { TypeId } from "../lib/personality";

export const APP_NAME = "Scroll Wrapped";
export const APP_SUBTITLE = "Your Instagram, unwrapped.";
const siteHost = ((import.meta as any).env?.VITE_SITE_URL ?? "").replace(/^https?:\/\//, "").replace(/\/+$/, "");
/** Printed on share cards. Left out until there's a real domain, so a workers.dev account name never ends up on them. */
export const SITE_URL: string = /\.workers\.dev$/i.test(siteHost) ? "" : siteHost;
export const CREATOR = "@varunontech";

type P = Record<string, string | number>;
type Line = (p: P) => string;

/** Text inside **double stars** renders bold. */
export interface Copy {
  introTitle: Line;
  introSub: Line;
  likesTitle: Line;
  likesSub: Line;
  crushTitle: Line;
  reelTitle: Line;
  reelSub: Line;
  topTitle: Line;
  quietTitle: Line;
  replyTitle: Line;
  replyFaster: Line;
  replySlower: Line;
  starterTitle: Line;
  starterFirst: Line;
  starterCome: Line;
  starterFair: Line;
  clockTitle: Line;
  clockOwl: Line;
  gridTitle: Line;
  followersTitle: Line;
  followersSub: Line;
  followersSee: Line;
  topicsTitle: Line;
  adsTitle: Line;
  adsSub: Line;
  adsNote: Line;
  searchTitle: Line;
  typeKicker: Line;
  shareToStory: Line;
  saveImage: Line;
  seeDashboard: Line;
  toastSaved: Line;
  types: Record<TypeId, { name: string; line: string }>;
}

const en: Copy = {
  introTitle: (p) => `Since **${p.joinYear}**, you've been busy.`,
  introSub: (p) => `${p.years} ${p.years === 1 ? "year" : "years"} on Instagram.`,
  likesTitle: (p) => `You've liked **${p.n}** posts.`,
  likesSub: (p) => `That's about ${p.perDay} a day.`,
  crushTitle: (p) => `The account you like the most: **${p.user}**, ${p.count} likes.`,
  reelTitle: (p) => `Your reel partner is **${p.name}**.`,
  reelSub: (p) => `You sent them **${p.count}** reels. They sent you ${p.back}.`,
  topTitle: () => `Your top 5 in DMs.`,
  quietTitle: () => `You keep your DMs small. Quality over quantity.`,
  replyTitle: (p) => `When ${p.name} texts, you reply in **${p.you}**. They take **${p.them}**.`,
  replyFaster: () => `You're the faster one 😅`,
  replySlower: () => `They're keeping you waiting 👀`,
  starterTitle: (p) => `You start **${p.pct}%** of your conversations.`,
  starterFirst: () => `You're the one who texts first.`,
  starterCome: () => `People come to you.`,
  starterFair: () => `It's a fair game.`,
  clockTitle: (p) => `You're most active at **${p.hour}**.`,
  clockOwl: (p) => `Certified night owl 🦉. ${p.pct}% of your activity is after midnight.`,
  gridTitle: (p) => `Your busiest day: **${p.date}**, ${p.count} actions.`,
  followersTitle: (p) => `**${p.followers}** followers. You follow **${p.following}**.`,
  followersSub: (p) => `**${p.n}** of them don't follow you back.`,
  followersSee: () => `See who`,
  topicsTitle: () => `Instagram's ads think you're into…`,
  adsTitle: (p) => `**${p.n}** advertisers have your information.`,
  adsSub: (p) => `${p.n} of them uploaded a list with your details.`,
  adsNote: () => `This comes from Instagram's own 'Advertisers using your activity or information' list.`,
  searchTitle: (p) => `Your most searched: **${p.value}** (${p.n} times).`,
  typeKicker: () => `Your type is`,
  shareToStory: () => `Share to story`,
  saveImage: () => `Save image`,
  seeDashboard: () => `See the full dashboard`,
  toastSaved: () => `Card saved. Post it on your story and tag ${CREATOR}!`,
  types: {
    midnight: { name: "The Midnight Scroller", line: "Your best scrolling happens when everyone's asleep." },
    reelDealer: { name: "The Reel Dealer", line: "You don't text. You send reels." },
    doubleTapper: { name: "The Double-Tapper", line: "Nobody gets past your feed without a like." },
    instant: { name: "The Instant Replier", line: "Texts first, replies fast. A rare breed." },
    mainCharacter: { name: "The Main Character", line: "People slide into your DMs. You decide." },
    commenter: { name: "The Comment Section Regular", line: "You're in every comment section." },
    collector: { name: "The Collector", line: "Saving it for later. Later never comes." },
    silent: { name: "The Silent Watcher", line: "Sees everything. Says nothing." },
    allRounder: { name: "The All-Rounder", line: "A bit of everything. Balanced, as all things should be." },
  },
};

const hi: Copy = {
  introTitle: (p) => `**${p.joinYear}** se, tum full busy ho.`,
  introSub: (p) => `${p.years} saal Instagram pe. Respect.`,
  likesTitle: (p) => `Tumne **${p.n}** posts like kiye hain. Bas karo 😅`,
  likesSub: (p) => `Matlab roz ke lagbhag ${p.perDay}.`,
  crushTitle: (p) => `Tumhara favourite account: **${p.user}**, ${p.count} likes.`,
  reelTitle: (p) => `Tumhara reel partner: **${p.name}**.`,
  reelSub: (p) => `Tumne unhe **${p.count}** reels bheje. Unhone tumhe ${p.back}.`,
  topTitle: () => `DMs mein tumhare top 5.`,
  quietTitle: () => `Tumhare DMs chhote hain. Quality over quantity.`,
  replyTitle: (p) => `Jab ${p.name} text karte hain, tum **${p.you}** mein reply karte ho. Woh lete hain **${p.them}**.`,
  replyFaster: () => `Tum zyada fast ho 😅`,
  replySlower: () => `Woh tumhe wait karwate hain 👀`,
  starterTitle: (p) => `Tum **${p.pct}%** baatein khud shuru karte ho.`,
  starterFirst: () => `Pehla text hamesha tumhara.`,
  starterCome: () => `Log khud tumhare paas aate hain.`,
  starterFair: () => `Barabar ka khel hai.`,
  clockTitle: (p) => `Tum sabse zyada active hote ho **${p.hour}** pe.`,
  clockOwl: (p) => `Raat ka raja 🦉. Tumhari ${p.pct}% activity midnight ke baad hai.`,
  gridTitle: (p) => `Tumhara sabse busy din: **${p.date}**, ${p.count} actions.`,
  followersTitle: (p) => `**${p.followers}** followers. Tum follow karte ho **${p.following}** ko.`,
  followersSub: (p) => `Unme se **${p.n}** tumhe follow back nahi karte.`,
  followersSee: () => `Dekho kaun`,
  topicsTitle: () => `Instagram ke ads ko lagta hai tumhe pasand hai…`,
  adsTitle: (p) => `**${p.n}** advertisers ke paas tumhari info hai.`,
  adsSub: (p) => `Unme se ${p.n} ne tumhari details wali list upload ki.`,
  adsNote: () => `Yeh Instagram ki apni 'Advertisers using your activity or information' list se hai.`,
  searchTitle: (p) => `Tumne sabse zyada search kiya: **${p.value}** (${p.n} baar).`,
  typeKicker: () => `Tumhara type hai`,
  shareToStory: () => `Story pe daalo`,
  saveImage: () => `Image save karo`,
  seeDashboard: () => `Poora dashboard dekho`,
  toastSaved: () => `Card save ho gaya. Story pe daalo aur ${CREATOR} ko tag karo!`,
  types: {
    midnight: { name: "The Midnight Scroller", line: "Sab so jaate hain, tab tumhari scrolling shuru hoti hai." },
    reelDealer: { name: "The Reel Dealer", line: "Tum text nahi karte. Tum reels bhejte ho." },
    doubleTapper: { name: "The Double-Tapper", line: "Tumhari feed se koi bina like ke nahi nikalta." },
    instant: { name: "The Instant Replier", line: "Pehle text, fast reply. Rare insaan ho." },
    mainCharacter: { name: "The Main Character", line: "Log tumhare DMs mein aate hain. Decide tum karte ho." },
    commenter: { name: "The Comment Section Regular", line: "Har comment section mein tum ho." },
    collector: { name: "The Collector", line: "Baad mein dekhenge. Baad kabhi nahi aata." },
    silent: { name: "The Silent Watcher", line: "Sab dekhte ho. Bolte kuch nahi." },
    allRounder: { name: "The All-Rounder", line: "Thoda sab kuch. Perfectly balanced." },
  },
};

export const COPY: Record<"en" | "hi", Copy> = { en, hi };
