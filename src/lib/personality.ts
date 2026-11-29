import type { Stats } from "./stats";

export type TypeId = "midnight" | "reelDealer" | "doubleTapper" | "instant" | "mainCharacter" | "commenter" | "collector" | "silent" | "allRounder";

export interface PersonalityInput {
  nightPct: number;
  reelsSent: number;
  likesPerDay: number;
  yourMedianMs: number;
  startPct: number;
  comments: number;
  saved: number;
  likes: number;
  messages: number;
}

export interface Personality {
  id: TypeId;
  emoji: string;
}

export const TYPE_EMOJI: Record<TypeId, string> = {
  midnight: "🦉",
  reelDealer: "📤",
  doubleTapper: "❤️",
  instant: "⚡",
  mainCharacter: "👑",
  commenter: "💬",
  collector: "🔖",
  silent: "👻",
  allRounder: "🎭",
};

/** First matching rule wins (plan section 6.6). */
export function pickType(i: PersonalityInput): TypeId {
  if (i.nightPct >= 30) return "midnight";
  if (i.reelsSent >= 2000) return "reelDealer";
  if (i.likesPerDay >= 50) return "doubleTapper";
  if (i.yourMedianMs < 5 * 60000 && i.startPct >= 55) return "instant";
  if (i.startPct <= 35) return "mainCharacter";
  if (i.comments >= 1000) return "commenter";
  if (i.saved >= 1000) return "collector";
  if (i.likes < 1000 && i.messages < 2000) return "silent";
  return "allRounder";
}

export function personalityInput(s: Stats, comments: number, saved: number): PersonalityInput {
  return {
    nightPct: s.nightPct,
    reelsSent: s.reelsSent,
    likesPerDay: s.likesPerDay,
    yourMedianMs: isFinite(s.overallYourMedian) ? s.overallYourMedian : Infinity,
    startPct: s.startPct,
    comments,
    saved,
    likes: s.likes,
    messages: s.messagesTotal,
  };
}
