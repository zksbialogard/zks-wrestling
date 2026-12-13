export const CLUB_NOTIFICATION_ROLES = [
  "rodzic",
  "zawodnik",
  "trener",
  "moderator",
  "admin",
] as const;

export function receivesClubNotifications(rola?: string) {
  return (CLUB_NOTIFICATION_ROLES as readonly string[]).includes(rola ?? "");
}

export function incomingUnreadIds(
  seenIds: readonly string[],
  currentIds: readonly string[]
) {
  const seen = new Set(seenIds);
  return currentIds.filter((id) => !seen.has(id));
}
