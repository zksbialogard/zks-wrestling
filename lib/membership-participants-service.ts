import { fetchAllClubChildren, type ClubChild } from "./firebase-children";
import { isChargeableMembershipParticipant } from "./membership-fee-roster";
import type { MembershipParticipantInsert, MembershipParticipantRecord } from "./membership-fee-types";
import type { ParsedParticipantRow } from "./membership-list-import";
import { waiveOpenMembershipFeesForParticipant } from "./membership-fees-db";
import {
  listMembershipParticipantsStrict,
  normalizeParticipantKey,
  updateMembershipParticipant,
  upsertMembershipParticipantsBulk,
} from "./membership-participants-db";

function normalizeName(value: string) {
  return normalizeParticipantKey(value, "");
}

function matchClubChild(
  row: Pick<ParsedParticipantRow, "child_name" | "child_surname">,
  children: ClubChild[]
) {
  const key = normalizeParticipantKey(row.child_name, row.child_surname);

  return children.find(
    (child) => normalizeParticipantKey(child.imie, child.nazwisko) === key
  );
}

function dedupeClubChildren(children: ClubChild[]) {
  const byId = new Map<string, ClubChild>();

  for (const child of children) {
    if (!child.id || !child.imie.trim() || !child.nazwisko.trim()) {
      continue;
    }

    byId.set(child.id, child);
  }

  return Array.from(byId.values());
}

function participantChildId(participant: MembershipParticipantRecord) {
  if (participant.child_id) {
    return participant.child_id;
  }

  return `participant:${participant.id}`;
}

export function resolveParticipantLinks(
  rows: ParsedParticipantRow[],
  children: ClubChild[]
): MembershipParticipantInsert[] {
  return rows.map((row) => {
    const matched = matchClubChild(row, children);

    return {
      child_name: row.child_name.trim(),
      child_surname: row.child_surname.trim(),
      child_id: matched?.id ?? null,
      parent_uid: matched?.parentUid ?? null,
      active: true,
      source: "import" as const,
      notes: row.notes ?? null,
    };
  });
}

export async function importMembershipParticipants(rows: ParsedParticipantRow[]) {
  const children = await fetchAllClubChildren();
  const prepared = resolveParticipantLinks(rows, children);
  const saved = await upsertMembershipParticipantsBulk(prepared);

  return {
    imported: saved.participants.length,
    added: saved.inserted.length,
    updated: saved.updated.length,
    linkedToApp: saved.participants.filter((item) => Boolean(item.parent_uid)).length,
    withoutApp: saved.participants.filter((item) => !item.parent_uid).length,
    participants: saved.participants,
  };
}

export async function previewMembershipParticipantsFromApp() {
  const [children, existing] = await Promise.all([
    fetchAllClubChildren(),
    listMembershipParticipantsStrict(),
  ]);

  const uniqueChildren = dedupeClubChildren(children);
  const byChildId = new Map(
    existing.filter((item) => item.child_id).map((item) => [item.child_id as string, item])
  );
  const byName = new Map(
    existing.map((item) => [
      normalizeParticipantKey(item.child_name, item.child_surname),
      item,
    ])
  );

  const rows = uniqueChildren.map((child) => {
    const nameKey = normalizeParticipantKey(child.imie, child.nazwisko);
    const existingParticipant =
      byChildId.get(child.id) || byName.get(nameKey) || null;

    return {
      child_id: child.id,
      child_name: child.imie,
      child_surname: child.nazwisko,
      parent_uid: child.parentUid,
      onList: Boolean(existingParticipant),
      participantId: existingParticipant?.id ?? null,
    };
  });

  return {
    totalInApp: rows.length,
    alreadyOnList: rows.filter((row) => row.onList).length,
    newToAdd: rows.filter((row) => !row.onList).length,
    rows,
  };
}

export async function saveMembershipRosterFromAdmin(
  children: Array<{
    id: string;
    imie: string;
    nazwisko: string;
    parentUid?: string | null;
  }>
) {
  const rows = children
    .filter((child) => child.id && child.imie.trim() && child.nazwisko.trim())
    .map((child) => ({
      child_name: child.imie.trim(),
      child_surname: child.nazwisko.trim(),
      child_id: child.id,
      parent_uid: child.parentUid || null,
      active: true,
      source: "app" as const,
    }));

  const saved = await upsertMembershipParticipantsBulk(rows, { preserveInactive: true });

  return {
    total: rows.length,
    added: saved.inserted.length,
    updated: saved.updated.length,
  };
}

export async function syncMembershipParticipantsFromApp(idToken?: string) {
  const children = dedupeClubChildren(await fetchAllClubChildren(idToken));
  const rows = children.map((child) => ({
    child_name: child.imie,
    child_surname: child.nazwisko,
    child_id: child.id,
    parent_uid: child.parentUid,
    active: true,
    source: "app" as const,
  }));

  const saved = await upsertMembershipParticipantsBulk(rows, { preserveInactive: true });

  return {
    totalInApp: children.length,
    added: saved.inserted.length,
    updated: saved.updated.length,
    synced: saved.participants.length,
    participants: saved.participants,
  };
}

export async function addMembershipParticipantManual(input: {
  child_name: string;
  child_surname: string;
  notes?: string | null;
  active?: boolean;
}) {
  const children = await fetchAllClubChildren();
  const matched = matchClubChild(
    { child_name: input.child_name, child_surname: input.child_surname },
    children
  );

  const saved = await upsertMembershipParticipantsBulk([
    {
      child_name: input.child_name.trim(),
      child_surname: input.child_surname.trim(),
      child_id: matched?.id ?? null,
      parent_uid: matched?.parentUid ?? null,
      notes: input.notes ?? null,
      active: input.active ?? true,
      source: "manual",
    },
  ]);

  const participant = saved.participants[0];

  if (!participant) {
    throw new Error("Nie udało się dodać uczestnika.");
  }

  return {
    participant,
    created: saved.inserted.length > 0,
    updated: saved.updated.length > 0,
    linkedToApp: Boolean(participant.parent_uid),
  };
}

export async function getActiveMembershipParticipantsForFees() {
  const participants = await listMembershipParticipantsStrict();
  return participants.filter((item) => isChargeableMembershipParticipant(item));
}

export async function removeMembershipParticipantFromFees(id: string) {
  const participants = await listMembershipParticipantsStrict();
  const participant = participants.find((item) => item.id === id);

  if (!participant) {
    throw new Error("Nie znaleziono uczestnika.");
  }

  await updateMembershipParticipant(id, { active: false });
  const waived = await waiveOpenMembershipFeesForParticipant(participant);

  return { participantId: id, waived };
}

export { participantChildId, matchClubChild, normalizeName };
