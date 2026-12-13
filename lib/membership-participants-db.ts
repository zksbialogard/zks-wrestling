import {
  isParticipantNameConflict,
  membershipParticipantWriteError,
  participantUniqueNameKey,
  planMembershipParticipantUpserts,
  type PlannedParticipantRow,
} from "./membership-participant-identity";
import { createSupabaseAdmin } from "./supabase";
import {
  supabaseRestInsert,
  supabaseRestInsertMany,
  supabaseRestPatch,
  supabaseRestSelect,
} from "./supabase-rest";
import type {
  MembershipParticipantInsert,
  MembershipParticipantRecord,
} from "./membership-fee-types";

function hasServiceRole() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

export function normalizeParticipantKey(childName: string, childSurname: string) {
  return `${childName}|${childSurname}`
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export type UpsertMembershipParticipantsResult = {
  inserted: MembershipParticipantRecord[];
  updated: MembershipParticipantRecord[];
  participants: MembershipParticipantRecord[];
};

export async function listMembershipParticipants(activeOnly = false) {
  if (!hasServiceRole()) return [];

  const supabase = createSupabaseAdmin();
  let query = supabase
    .from("membership_participants")
    .select("*")
    .order("child_surname", { ascending: true })
    .order("child_name", { ascending: true });

  if (activeOnly) {
    query = query.eq("active", true);
  }

  const { data, error } = await query;

  if (error) {
    console.error("listMembershipParticipants:", error);
    return [];
  }

  return (data || []) as MembershipParticipantRecord[];
}

export async function getMembershipParticipantById(id: string) {
  if (!hasServiceRole()) return null;

  const supabase = createSupabaseAdmin();
  const { data, error } = await supabase
    .from("membership_participants")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("getMembershipParticipantById:", error);
    return null;
  }

  return data as MembershipParticipantRecord | null;
}

export async function createMembershipParticipant(input: MembershipParticipantInsert) {
  const result = await upsertMembershipParticipantsBulk([input]);
  const participant = result.participants[0];

  if (!participant) {
    throw new Error("Nie udało się zapisać uczestnika.");
  }

  return participant;
}

const PARTICIPANT_PAGE_SIZE = 1000;

function participantWritePayload(row: PlannedParticipantRow) {
  return {
    child_name: row.child_name.trim(),
    child_surname: row.child_surname.trim(),
    child_id: row.child_id,
    parent_uid: row.parent_uid,
    active: row.active,
    source: row.source,
    notes: row.notes,
    updated_at: new Date().toISOString(),
  };
}

function recordFromWrite(
  id: string,
  row: PlannedParticipantRow,
  previous?: MembershipParticipantRecord | null
): MembershipParticipantRecord {
  const now = new Date().toISOString();

  return {
    id,
    child_name: row.child_name.trim(),
    child_surname: row.child_surname.trim(),
    child_id: row.child_id,
    parent_uid: row.parent_uid,
    active: row.active,
    source: row.source,
    notes: row.notes,
    created_at: previous?.created_at || now,
    updated_at: now,
  };
}

export async function listMembershipParticipantsStrict() {
  const rows = await readAllMembershipParticipants();

  return rows.sort((left, right) => {
    const surname = left.child_surname.localeCompare(right.child_surname, "pl");
    if (surname !== 0) return surname;
    return left.child_name.localeCompare(right.child_name, "pl");
  });
}

async function readAllMembershipParticipants() {
  const rows: MembershipParticipantRecord[] = [];

  for (let offset = 0; offset < 10000; offset += PARTICIPANT_PAGE_SIZE) {
    const page = await supabaseRestSelect<MembershipParticipantRecord>(
      "membership_participants",
      {},
      {
        order: "id.asc",
        limit: PARTICIPANT_PAGE_SIZE,
        offset,
      }
    );

    rows.push(...page);

    if (page.length < PARTICIPANT_PAGE_SIZE) {
      break;
    }
  }

  return rows;
}

async function patchParticipant(id: string, row: PlannedParticipantRow, attempt = 0) {
  const surname =
    attempt === 0
      ? row.child_surname
      : `${row.child_surname.trim()} · ${row.child_id || id}-${attempt + 1}`;

  try {
    await supabaseRestPatch(
      "membership_participants",
      { id: `eq.${id}` },
      participantWritePayload({ ...row, child_surname: surname })
    );
    return surname;
  } catch (error) {
    if (!isParticipantNameConflict(error) || attempt >= 4) {
      throw error;
    }

    return patchParticipant(id, row, attempt + 1);
  }
}

async function insertParticipantRow(
  row: PlannedParticipantRow,
  attempt = 0
): Promise<MembershipParticipantRecord> {
  const surname =
    attempt === 0
      ? row.child_surname
      : `${row.child_surname.trim().replace(/(?: · [A-Za-z0-9_-]+)+$/u, "")} · ${row.child_id || "id"}-${attempt + 1}`;

  try {
    const created = await supabaseRestInsert("membership_participants", participantWritePayload({
      ...row,
      child_surname: surname,
    }));

    return created as MembershipParticipantRecord;
  } catch (error) {
    if (!isParticipantNameConflict(error) || attempt >= 4) {
      throw error;
    }

    const existing = await readAllMembershipParticipants();
    const byChild = row.child_id
      ? existing.find((item) => item.child_id === row.child_id)
      : undefined;
    const attemptedKey = participantUniqueNameKey(row.child_name, surname);
    const byName = existing.find(
      (item) => participantUniqueNameKey(item.child_name, item.child_surname) === attemptedKey
    );
    const samePerson =
      byName && (!row.child_id || !byName.child_id || byName.child_id === row.child_id);
    const match = byChild || (samePerson ? byName : undefined);

    if (match) {
      const storedSurname = await patchParticipant(match.id, {
        ...row,
        child_surname: byName && byName.id !== match.id ? surname : row.child_surname,
      });

      return recordFromWrite(match.id, { ...row, child_surname: storedSurname }, match);
    }

    return insertParticipantRow(row, attempt + 1);
  }
}

async function insertPlannedParticipants(rows: PlannedParticipantRow[]) {
  if (!rows.length) {
    return [] as MembershipParticipantRecord[];
  }

  try {
    return (await supabaseRestInsertMany(
      "membership_participants",
      rows.map((row) => participantWritePayload(row))
    )) as MembershipParticipantRecord[];
  } catch (error) {
    if (!isParticipantNameConflict(error)) {
      throw error;
    }

    console.error("membership participants: kolizja imienia i nazwiska, zapis pojedynczo");
    const inserted: MembershipParticipantRecord[] = [];

    for (const row of rows) {
      inserted.push(await insertParticipantRow(row));
    }

    return inserted;
  }
}

export async function upsertMembershipParticipantsBulk(
  inputs: MembershipParticipantInsert[],
  options: { preserveInactive?: boolean } = {}
): Promise<UpsertMembershipParticipantsResult> {
  if (!inputs.length) {
    return { inserted: [], updated: [], participants: [] };
  }

  try {
    const existing = await readAllMembershipParticipants();
    const plan = planMembershipParticipantUpserts(existing, inputs, options);
    const existingById = new Map(existing.map((item) => [item.id, item]));
    const updated: MembershipParticipantRecord[] = [];

    for (const item of plan) {
      if (item.action !== "update" || !item.id) {
        continue;
      }

      const storedSurname = await patchParticipant(item.id, item.row);
      updated.push(
        recordFromWrite(
          item.id,
          { ...item.row, child_surname: storedSurname },
          existingById.get(item.id)
        )
      );
    }

    const inserted = await insertPlannedParticipants(
      plan.filter((item) => item.action === "insert").map((item) => item.row)
    );

    return {
      inserted,
      updated,
      participants: [...inserted, ...updated],
    };
  } catch (error) {
    throw membershipParticipantWriteError(error);
  }
}

export async function updateMembershipParticipant(
  id: string,
  updates: Partial<MembershipParticipantInsert> & { active?: boolean }
) {
  await supabaseRestPatch(
    "membership_participants",
    { id: `eq.${id}` },
    {
      ...updates,
      updated_at: new Date().toISOString(),
    }
  );

  return getMembershipParticipantById(id);
}

export async function deleteMembershipParticipant(id: string) {
  const supabase = createSupabaseAdmin();
  const { error } = await supabase.from("membership_participants").delete().eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function deactivateAllMembershipParticipants() {
  const supabase = createSupabaseAdmin();
  const { error } = await supabase
    .from("membership_participants")
    .update({ active: false, updated_at: new Date().toISOString() })
    .eq("active", true);

  if (error) {
    throw new Error(error.message);
  }
}
