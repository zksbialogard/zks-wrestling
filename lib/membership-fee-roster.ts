export function isChargeableMembershipParticipant(participant: {
  active: boolean;
  parent_uid?: string | null;
  source?: string | null;
}) {
  if (!participant.active) {
    return false;
  }

  if (participant.parent_uid || participant.source === "app") {
    return true;
  }

  return participant.source === "manual" || participant.source === "import";
}
