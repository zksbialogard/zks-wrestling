import { createSupabaseAdmin } from "./supabase";
import {
  supabaseRestInsert,
  supabaseRestInsertMany,
  supabaseRestPatch,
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

function findExistingParticipant(
  input: MembershipParticipantInsert,
  byChildId: Map<string, MembershipParticipantRecord>,
  byName: Map<string, MembershipParticipantRecord>
) {
  if (input.child_id) {
    const byId = byChildId.get(input.child_id);
    if (byId) {
      return byId;
    }
  }

  return byName.get(normalizeParticipantKey(input.child_name, input.child_surname));
}

export async function upsertMembershipParticipantsBulk(
  inputs: MembershipParticipantInsert[]
): Promise<UpsertMembershipParticipantsResult> {
  if (!inputs.length) {
    return { inserted: [], updated: [], participants: [] };
  }

  const existing = await listMembershipParticipants(false);
  const byChildId = new Map<string, MembershipParticipantRecord>();
  const byName = new Map<string, MembershipParticipantRecord>();

  for (const item of existing) {
    if (item.child_id) {
      byChildId.set(item.child_id, item);
    }

    byName.set(normalizeParticipantKey(item.child_name, item.child_surname), item);
  }

  const toInsert: MembershipParticipantInsert[] = [];
  const updated: MembershipParticipantRecord[] = [];

  for (const input of inputs) {
    const found = findExistingParticipant(input, byChildId, byName);

    if (found) {
      const nextActive = input.active ?? true;
      const nextChildId = input.child_id ?? found.child_id ?? null;
      const nextParentUid = input.parent_uid ?? found.parent_uid ?? null;
      const nextNotes = input.notes ?? found.notes ?? null;
      const nextSource = input.source ?? found.source;
      const unchanged =
        found.active === nextActive &&
        found.child_name === input.child_name.trim() &&
        found.child_surname === input.child_surname.trim() &&
        (found.child_id ?? null) === nextChildId &&
        (found.parent_uid ?? null) === nextParentUid &&
        (found.notes ?? null) === nextNotes &&
        found.source === nextSource;

      if (unchanged) {
        continue;
      }

      await supabaseRestPatch(
        "membership_participants",
        { id: `eq.${found.id}` },
        {
          active: input.active ?? true,
          child_name: input.child_name.trim(),
          child_surname: input.child_surname.trim(),
          child_id: input.child_id ?? found.child_id,
          parent_uid: input.parent_uid ?? found.parent_uid,
          notes: input.notes ?? found.notes,
          source: input.source ?? found.source,
          updated_at: new Date().toISOString(),
        }
      );
      const refreshed = await getMembershipParticipantById(found.id);
      if (refreshed) {
        updated.push(refreshed);
        if (refreshed.child_id) {
          byChildId.set(refreshed.child_id, refreshed);
        }
        byName.set(
          normalizeParticipantKey(refreshed.child_name, refreshed.child_surname),
          refreshed
        );
      }
      continue;
    }

    toInsert.push(input);
  }

  const inserted = toInsert.length
    ? ((await supabaseRestInsertMany("membership_participants", toInsert.map((item) => ({
        ...item,
        child_name: item.child_name.trim(),
        child_surname: item.child_surname.trim(),
        active: item.active ?? true,
        source: item.source ?? "import",
        updated_at: new Date().toISOString(),
      })))) as MembershipParticipantRecord[])
    : [];

  for (const item of inserted) {
    if (item.child_id) {
      byChildId.set(item.child_id, item);
    }
    byName.set(normalizeParticipantKey(item.child_name, item.child_surname), item);
  }

  return {
    inserted,
    updated,
    participants: [...inserted, ...updated],
  };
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
