import { createSupabaseAdmin } from "./supabase";
import { supabaseRestInsert, supabaseRestInsertMany, supabaseRestPatch } from "./supabase-rest";
import type {
  MembershipFeeInsert,
  MembershipFeeRecord,
  MembershipFeeStatus,
} from "./membership-fee-types";
import type { MembershipPaymentMethod } from "./membership-payment-config";

function hasServiceRole() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

export async function listMembershipFeesForParent(parentUid: string) {
  if (!hasServiceRole()) return [];

  const supabase = createSupabaseAdmin();
  const { data, error } = await supabase
    .from("membership_fees")
    .select("*")
    .eq("parent_uid", parentUid)
    .order("period_month", { ascending: false });

  if (error) {
    console.error("listMembershipFeesForParent:", error);
    return [];
  }

  return (data || []) as MembershipFeeRecord[];
}

export async function listMembershipFeesForPeriod(periodMonth: string) {
  if (!hasServiceRole()) return [];

  const supabase = createSupabaseAdmin();
  const { data, error } = await supabase
    .from("membership_fees")
    .select("*")
    .eq("period_month", periodMonth)
    .order("child_surname", { ascending: true });

  if (error) {
    console.error("listMembershipFeesForPeriod:", error);
    return [];
  }

  return (data || []) as MembershipFeeRecord[];
}

export async function getMembershipFeeById(id: string) {
  if (!hasServiceRole()) return null;

  const supabase = createSupabaseAdmin();
  const { data, error } = await supabase
    .from("membership_fees")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("getMembershipFeeById:", error);
    return null;
  }

  return data as MembershipFeeRecord | null;
}

export async function createMembershipFeesBulk(inputs: MembershipFeeInsert[]) {
  if (!inputs.length) {
    return [] as MembershipFeeRecord[];
  }

  const rows = inputs.map((input) => ({
    ...input,
    amount_grosze: input.amount_grosze ?? 15000,
    status: input.status ?? "due",
    updated_at: new Date().toISOString(),
  }));

  try {
    return (await supabaseRestInsertMany("membership_fees", rows)) as MembershipFeeRecord[];
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const duplicate = message.includes("duplicate key") || message.includes("membership_fees_child_period_uidx");

    if (!duplicate) {
      throw error;
    }

    const created: MembershipFeeRecord[] = [];

    for (const row of rows) {
      try {
        created.push((await supabaseRestInsert("membership_fees", row)) as MembershipFeeRecord);
      } catch (rowError) {
        const rowMessage = rowError instanceof Error ? rowError.message : "";
        const rowDuplicate =
          rowMessage.includes("duplicate key") || rowMessage.includes("membership_fees_child_period_uidx");

        if (!rowDuplicate) {
          throw rowError;
        }
      }
    }

    return created;
  }
}

export async function listUnpaidMembershipFees() {
  if (!hasServiceRole()) return [];

  const supabase = createSupabaseAdmin();
  const { data, error } = await supabase
    .from("membership_fees")
    .select("*")
    .in("status", ["due", "overdue"])
    .order("due_date", { ascending: true });

  if (error) {
    console.error("listUnpaidMembershipFees:", error);
    return [];
  }

  return (data || []) as MembershipFeeRecord[];
}

export async function updateMembershipFeeStatus(
  id: string,
  status: MembershipFeeStatus,
  options: {
    recordedByUid?: string;
    paidNote?: string | null;
    paymentMethod?: MembershipPaymentMethod | null;
  } = {}
) {
  const updates: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString(),
  };

  if (status === "paid") {
    updates.paid_at = new Date().toISOString();
    updates.recorded_by_uid = options.recordedByUid || null;
    updates.paid_note = options.paidNote || null;
    updates.payment_method = options.paymentMethod || null;
    updates.parent_reported_method = null;
    updates.parent_reported_at = null;
  } else {
    updates.paid_at = null;
    updates.recorded_by_uid = null;
    updates.paid_note = null;
    updates.payment_method = null;
  }

  await supabaseRestPatch("membership_fees", { id: `eq.${id}` }, updates);

  return getMembershipFeeById(id);
}

export async function updateMembershipFeeIdentity(
  id: string,
  updates: {
    child_id: string;
    child_name: string;
    child_surname: string;
    parent_uid?: string | null;
    participant_id?: string | null;
  }
) {
  await supabaseRestPatch(
    "membership_fees",
    { id: `eq.${id}` },
    {
      ...updates,
      updated_at: new Date().toISOString(),
    }
  );

  return getMembershipFeeById(id);
}

export async function recordParentPaymentReport(
  id: string,
  method: "transfer" | "blik" | "cash"
) {
  await supabaseRestPatch(
    "membership_fees",
    { id: `eq.${id}` },
    {
      parent_reported_method: method,
      parent_reported_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  );

  return getMembershipFeeById(id);
}

export async function clearParentPaymentReport(id: string) {
  await supabaseRestPatch(
    "membership_fees",
    { id: `eq.${id}` },
    {
      parent_reported_method: null,
      parent_reported_at: null,
      updated_at: new Date().toISOString(),
    }
  );

  return getMembershipFeeById(id);
}

export async function markOverdueFeesForPeriod(periodMonth: string, todayKey: string) {
  if (!hasServiceRole()) return 0;

  const supabase = createSupabaseAdmin();
  const { data, error } = await supabase
    .from("membership_fees")
    .update({
      status: "overdue",
      updated_at: new Date().toISOString(),
    })
    .eq("period_month", periodMonth)
    .eq("status", "due")
    .lt("due_date", todayKey)
    .select("id");

  if (error) {
    console.error("markOverdueFeesForPeriod:", error);
    return 0;
  }

  return data?.length ?? 0;
}

export async function hasReminderBeenSent(feeId: string, reminderKey: string) {
  if (!hasServiceRole()) return false;

  const supabase = createSupabaseAdmin();
  const { data, error } = await supabase
    .from("membership_fee_reminders")
    .select("id")
    .eq("fee_id", feeId)
    .eq("reminder_key", reminderKey)
    .maybeSingle();

  if (error) {
    console.error("hasReminderBeenSent:", error);
    return false;
  }

  return Boolean(data);
}

export async function recordReminderSent(feeId: string, reminderKey: string) {
  try {
    await supabaseRestInsert("membership_fee_reminders", {
      fee_id: feeId,
      reminder_key: reminderKey,
    });
  } catch (error) {
    console.error("recordReminderSent:", error);
  }
}

export async function countMembershipFeesByStatus(periodMonth: string) {
  const fees = await listMembershipFeesForPeriod(periodMonth);

  return fees.reduce(
    (acc, fee) => {
      acc.total += 1;
      acc.amountTotal += fee.amount_grosze;

      if (fee.status === "paid") {
        acc.paid += 1;
        acc.amountPaid += fee.amount_grosze;
      } else if (fee.status === "waived") {
        acc.waived += 1;
      } else {
        acc.unpaid += 1;
        acc.amountUnpaid += fee.amount_grosze;
        if (fee.parent_reported_method) {
          acc.pendingVerification += 1;
        }
      }

      return acc;
    },
    {
      total: 0,
      paid: 0,
      unpaid: 0,
      waived: 0,
      amountTotal: 0,
      amountPaid: 0,
      amountUnpaid: 0,
      pendingVerification: 0,
    }
  );
}

export async function waiveOpenMembershipFeesForParticipant(participant: {
  id: string;
  child_id?: string | null;
}) {
  if (!hasServiceRole()) return 0;

  const supabase = createSupabaseAdmin();
  const filters = [`participant_id.eq.${participant.id}`];

  if (participant.child_id) {
    filters.push(`child_id.eq.${participant.child_id}`);
  }

  const { data, error } = await supabase
    .from("membership_fees")
    .update({
      status: "waived",
      updated_at: new Date().toISOString(),
    })
    .or(filters.join(","))
    .in("status", ["due", "overdue"])
    .select("id");

  if (error) {
    throw new Error(error.message);
  }

  return data?.length ?? 0;
}
