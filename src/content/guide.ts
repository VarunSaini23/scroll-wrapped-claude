/** Steps to request the data download. Instagram renames menus often: update here. */
export const GUIDE_LAST_CHECKED = "November 2026";

export interface GuideStep {
  title: string;
  body: string;
  mock: "menu" | "account" | "pick" | "format" | "create" | "download";
}

export const GUIDE_STEPS: GuideStep[] = [
  {
    title: "Open Accounts Center",
    body: "Open Instagram → your profile → ☰ menu → Accounts Center → Your information and permissions → Download your information.",
    mock: "menu",
  },
  {
    title: "Pick your account",
    body: "Tap Download or transfer information, then choose your Instagram account.",
    mock: "account",
  },
  {
    title: "Choose what to include",
    body: "Choose Some of your information and tick: Messages, Likes, Comments, Followers and following, Saved, Ads information, Your topics / Preferences, Searches, Personal information. (Or All available information, which is bigger.)",
    mock: "pick",
  },
  {
    title: "Pick JSON",
    body: "Choose Download to device → Date range: All time → Format: JSON (very important: not HTML) → Media quality: Low.",
    mock: "format",
  },
  {
    title: "Create files",
    body: "Tap Create files. Instagram emails you when it's ready. This can take a few minutes or a few days.",
    mock: "create",
  },
  {
    title: "Come back here",
    body: "Download the zip, come back here, and tap Use my Instagram data.",
    mock: "download",
  },
];
