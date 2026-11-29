/** Auto-generated lines Instagram puts in DMs. Excluded from text stats. */
export const SYSTEM_STRINGS: RegExp[] = [
  /^liked a message$/i,
  /^reacted .{1,8} to your message\s*$/i,
  /^.{1,60} reacted .{1,8} to your message\s*$/i,
  /^you sent an attachment\.?$/i,
  /^.{1,60} sent an attachment\.?$/i,
  /^you missed a (video|audio) chat$/i,
  /^(video|audio) chat ended$/i,
  /^.{1,60} started a (video|audio) chat$/i,
  /^.{1,60} named the group .*/i,
  /^.{1,60} added .{1,60} to the group\.?$/i,
  /^.{1,60} left the group\.?$/i,
  /^.{1,60} changed the group photo\.?$/i,
  /^unsent a message$/i,
  /^this message was deleted$/i,
  /^.{1,60} shared a story\.?$/i,
  /^mentioned you in their story$/i,
];

export function isSystemString(s: string): boolean {
  const t = s.trim();
  return SYSTEM_STRINGS.some((r) => r.test(t));
}
