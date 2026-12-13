import type {
  MembershipParticipantInsert,
  MembershipParticipantRecord,
} from "./membership-fee-types";

/**
 * Klucz zgodny z indeksem membership_participants_name_uidx:
 * lower(trim(child_name)), lower(trim(child_surname)).
 * trim w Postgresie zdejmuje tylko spacje, nie inne białe znaki.
 */
export function participantUniqueNameKey(childName: string, childSurname: string) {
  return `${foldLikePostgres(childName)}\u0000${foldLikePostgres(childSurname)}`;
}

function foldLikePostgres(value: string) {
  return value.replace(/^ +| +$/g, "").toLowerCase();
}

export function participantDisambiguationToken(childId: string) {
  const compact = childId.replace(/[^A-Za-z0-9_-]/g, "");
  return compact || "id";
}

export function disambiguatedParticipantSurname(surname: string, childId: string) {
  const base = surname.trim().replace(/(?: · [A-Za-z0-9_-]+)+$/u, "");
  return `${base} · ${participantDisambiguationToken(childId)}`;
}

export function isParticipantNameConflict(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || "");
  return (
    message.includes("membership_participants_name_uidx") ||
    message.includes("duplicate key value")
  );
}

export function membershipParticipantWriteError(error: unknown) {
  const message = error instanceof Error ? error.message : "";

  if (isParticipantNameConflict(error)) {
    return new Error(
      "Nie udało się zapisać uczestników o tym samym imieniu i nazwisku. Odśwież stronę i spróbuj ponownie."
    );
  }

  if (message.includes("SUPABASE_SERVICE_ROLE_KEY_MISSING")) {
    return new Error("Brak konfiguracji zapisu składek. Ustaw SUPABASE_SERVICE_ROLE_KEY.");
  }

  if (error instanceof Error && message) {
    return error;
  }

  return new Error("Nie udało się zapisać listy składek. Spróbuj ponownie za chwilę.");
}

export type PlannedParticipantRow = {
  child_name: string;
  child_surname: string;
  child_id: string | null;
  parent_uid: string | null;
  active: boolean;
  source: "manual" | "import" | "app";
  notes: string | null;
};

export type PlannedParticipantWrite = {
  action: "insert" | "update" | "keep";
  id: string | null;
  row: PlannedParticipantRow;
};

type PreparedParticipant = PlannedParticipantRow & {
  parentProvided: boolean;
  notesProvided: boolean;
};

type ParticipantSlot = PlannedParticipantRow & {
  id: string | null;
  nameKey: string;
  action: "insert" | "update" | "keep" | "existing";
  touched: boolean;
};

function prepareInputs(inputs: MembershipParticipantInsert[]) {
  const withoutId: PreparedParticipant[] = [];
  const byChildId = new Map<string, PreparedParticipant>();

  for (const input of inputs) {
    const childName = input.child_name?.trim() || "";
    const childSurname = input.child_surname?.trim() || "";
    const childId = input.child_id?.trim() || null;

    if (!childName || !childSurname) {
      continue;
    }

    const prepared: PreparedParticipant = {
      child_name: childName,
      child_surname: childSurname,
      child_id: childId,
      parent_uid: input.parent_uid ?? null,
      active: input.active ?? true,
      source: input.source ?? "import",
      notes: input.notes ?? null,
      parentProvided: "parent_uid" in input,
      notesProvided: "notes" in input,
    };

    if (childId) {
      byChildId.set(childId, prepared);
      continue;
    }

    withoutId.push(prepared);
  }

  const withId = Array.from(byChildId.values()).sort((left, right) =>
    left.child_id! < right.child_id! ? -1 : left.child_id! > right.child_id! ? 1 : 0
  );

  return [...withId, ...withoutId];
}

function rowFromSlot(slot: ParticipantSlot): PlannedParticipantRow {
  return {
    child_name: slot.child_name,
    child_surname: slot.child_surname,
    child_id: slot.child_id,
    parent_uid: slot.parent_uid,
    active: slot.active,
    source: slot.source,
    notes: slot.notes,
  };
}

export function planMembershipParticipantUpserts(
  existing: MembershipParticipantRecord[],
  inputs: MembershipParticipantInsert[],
  options: { preserveInactive?: boolean } = {}
): PlannedParticipantWrite[] {
  const byName = new Map<string, ParticipantSlot>();
  const byChildId = new Map<string, ParticipantSlot>();
  const touched: ParticipantSlot[] = [];

  const touch = (slot: ParticipantSlot) => {
    if (slot.touched) return;
    slot.touched = true;
    touched.push(slot);
  };

  const occupyName = (slot: ParticipantSlot, childName: string, childSurname: string) => {
    const nextKey = participantUniqueNameKey(childName, childSurname);

    if (slot.nameKey !== nextKey && byName.get(slot.nameKey) === slot) {
      byName.delete(slot.nameKey);
    }

    slot.child_name = childName;
    slot.child_surname = childSurname;
    slot.nameKey = nextKey;
    byName.set(nextKey, slot);
  };

  const chooseSurname = (
    childName: string,
    childSurname: string,
    childId: string | null,
    self: ParticipantSlot | null
  ) => {
    const cleanKey = participantUniqueNameKey(childName, childSurname);
    const occupant = byName.get(cleanKey);

    if (!occupant || occupant === self || (childId && occupant.child_id === childId)) {
      return childSurname;
    }

    const baseToken = participantDisambiguationToken(childId || self?.id || "rekord");

    for (let attempt = 0; attempt < 30; attempt += 1) {
      const token = attempt === 0 ? baseToken : `${baseToken}-${attempt + 1}`;
      const candidate = disambiguatedParticipantSurname(childSurname, token);
      const key = participantUniqueNameKey(childName, candidate);
      const taken = byName.get(key);

      if (!taken || taken === self || (childId && taken.child_id === childId)) {
        return candidate;
      }
    }

    return disambiguatedParticipantSurname(childSurname, `${baseToken}-x`);
  };

  const apply = (slot: ParticipantSlot, input: PreparedParticipant, childSurname: string) => {
    const nextParent = input.parentProvided ? input.parent_uid : slot.parent_uid;
    const nextNotes = input.notesProvided ? input.notes : slot.notes;
    const nextActive =
      options.preserveInactive && slot.id && slot.active === false ? false : input.active;
    const changed =
      slot.child_name !== input.child_name ||
      slot.child_surname !== childSurname ||
      slot.child_id !== (input.child_id ?? slot.child_id) ||
      slot.parent_uid !== nextParent ||
      slot.active !== nextActive ||
      slot.source !== input.source ||
      slot.notes !== nextNotes;

    occupyName(slot, input.child_name, childSurname);
    slot.child_id = input.child_id ?? slot.child_id;
    slot.parent_uid = nextParent;
    slot.active = nextActive;
    slot.source = input.source;
    slot.notes = nextNotes;

    if (slot.child_id) {
      byChildId.set(slot.child_id, slot);
    }

    if (!slot.id) {
      slot.action = "insert";
    } else if (changed) {
      slot.action = "update";
    } else if (slot.action === "existing") {
      slot.action = "keep";
    }

    touch(slot);
  };

  for (const item of existing) {
    const childId = item.child_id?.trim() || null;
    const slot: ParticipantSlot = {
      id: item.id,
      child_name: item.child_name,
      child_surname: item.child_surname,
      child_id: childId,
      parent_uid: item.parent_uid ?? null,
      active: item.active,
      source: item.source,
      notes: item.notes ?? null,
      nameKey: participantUniqueNameKey(item.child_name, item.child_surname),
      action: "existing",
      touched: false,
    };

    byName.set(slot.nameKey, slot);
    if (childId) {
      byChildId.set(childId, slot);
    }
  }

  for (const input of prepareInputs(inputs)) {
    if (input.child_id) {
      const byId = byChildId.get(input.child_id);

      if (byId) {
        apply(byId, input, chooseSurname(input.child_name, input.child_surname, input.child_id, byId));
        continue;
      }
    }

    const nameOwner = byName.get(participantUniqueNameKey(input.child_name, input.child_surname));
    const samePerson =
      nameOwner &&
      (!input.child_id || !nameOwner.child_id || nameOwner.child_id === input.child_id);

    if (nameOwner && samePerson) {
      apply(
        nameOwner,
        input,
        chooseSurname(input.child_name, input.child_surname, input.child_id, nameOwner)
      );
      continue;
    }

    const childSurname = chooseSurname(input.child_name, input.child_surname, input.child_id, null);
    const slot: ParticipantSlot = {
      id: null,
      child_name: input.child_name,
      child_surname: childSurname,
      child_id: input.child_id,
      parent_uid: input.parent_uid,
      active: input.active,
      source: input.source,
      notes: input.notes,
      nameKey: "",
      action: "insert",
      touched: false,
    };

    occupyName(slot, input.child_name, childSurname);
    if (slot.child_id) {
      byChildId.set(slot.child_id, slot);
    }
    touch(slot);
  }

  return touched.map((slot) => {
    const action: PlannedParticipantWrite["action"] = !slot.id
      ? "insert"
      : slot.action === "update"
        ? "update"
        : "keep";

    return {
      action,
      id: slot.id,
      row: rowFromSlot(slot),
    };
  });
}
