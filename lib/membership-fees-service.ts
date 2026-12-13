import {
  countMembershipFeesByStatus,
  createMembershipFeesBulk,
  getMembershipFeeById,
  hasReminderBeenSent,
  listMembershipFeesForPeriod,
  listUnpaidMembershipFees,
  markOverdueFeesForPeriod,
  recordReminderSent,
  clearParentPaymentReport,
  recordParentPaymentReport,
  updateMembershipFeeIdentity,
  updateMembershipFeeStatus,
} from "./membership-fees-db";

import {
  MEMBERSHIP_FEE_DUE_DAY,
  MEMBERSHIP_FEE_GROSZE,
  currentPeriodMonth,
  dueDateForPeriod,
  formatMembershipAmount,
  formatPeriodMonthLabel,
  isMembershipPeriodAllowed,
  getWarsawCalendarParts,
  membershipFeeAdminNotifyLabel,
  membershipFeeTitle,
  hasPendingParentPaymentReport,
  parentCanUndoOwnMembershipFee,
  type MembershipFeeRecord,
  type MembershipFeeStatus,
  type MembershipParticipantRecord,
} from "./membership-fee-types";
import {
  getActiveMembershipParticipantsForFees,
  participantChildId,
  saveMembershipRosterFromAdmin,
  syncMembershipParticipantsFromApp,
} from "./membership-participants-service";
import { normalizeParticipantKey } from "./membership-participants-db";
import {
  MEMBERSHIP_BANK_ACCOUNT_DISPLAY,
  MEMBERSHIP_BLIK_PHONE_DISPLAY,
  membershipPaymentMethodLabel,
  type MembershipPaymentMethod,
} from "./membership-payment-config";
import { createNotificationRecordsBulk } from "./notifications-db";
import { fetchAdminUsersFromFirestore } from "./firebase-parents";
import { listAdminUsersFromDb } from "./parent-users-db";
import { sendWebPushToUsers } from "./web-push-service";

function todayDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function daysUntilDue(dueDate: string, today = todayDateKey()) {
  const due = new Date(`${dueDate}T12:00:00`);
  const now = new Date(`${today}T12:00:00`);
  return Math.round((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function paymentOptionsText() {
  return `Przelew: ${MEMBERSHIP_BANK_ACCOUNT_DISPLAY}, BLIK: ${MEMBERSHIP_BLIK_PHONE_DISPLAY}, gotówka u trenera.`;
}

function feeMatchesParticipant(fee: MembershipFeeRecord, participant: MembershipParticipantRecord) {
  const targetChildId = participantChildId(participant);
  const sameName =
    normalizeParticipantKey(fee.child_name, fee.child_surname) ===
    normalizeParticipantKey(participant.child_name, participant.child_surname);

  return (
    fee.participant_id === participant.id ||
    fee.child_id === targetChildId ||
    fee.child_id === `participant:${participant.id}` ||
    sameName
  );
}

async function alignFeesWithAppParticipants(
  periodMonth: string,
  participants: MembershipParticipantRecord[]
) {
  const fees = await listMembershipFeesForPeriod(periodMonth);
  const byChildId = new Map(fees.map((fee) => [fee.child_id, fee]));

  for (const participant of participants) {
    const targetChildId = participantChildId(participant);
    const match = fees.find((fee) => feeMatchesParticipant(fee, participant));

    if (!match) {
      continue;
    }

    const previousChildId = match.child_id;
    const occupant = byChildId.get(targetChildId);
    const childIdTakenByOther = Boolean(occupant && occupant.id !== match.id);
    const nextChildId = childIdTakenByOther ? previousChildId : targetChildId;
    const nextParentUid = participant.parent_uid ?? match.parent_uid ?? null;

    if (
      match.child_id === nextChildId &&
      (match.parent_uid ?? null) === nextParentUid &&
      match.participant_id === participant.id &&
      match.child_name === participant.child_name &&
      match.child_surname === participant.child_surname
    ) {
      continue;
    }

    await updateMembershipFeeIdentity(match.id, {
      child_id: nextChildId,
      child_name: participant.child_name,
      child_surname: participant.child_surname,
      parent_uid: nextParentUid,
      participant_id: participant.id,
    });

    match.child_id = nextChildId;
    match.parent_uid = nextParentUid;
    match.participant_id = participant.id;
    match.child_name = participant.child_name;
    match.child_surname = participant.child_surname;

    if (!childIdTakenByOther && previousChildId !== nextChildId) {
      byChildId.delete(previousChildId);
      byChildId.set(nextChildId, match);
    }
  }
}

export async function generateFeesFromAdminRoster(
  periodMonth: string,
  children: Array<{
    id: string;
    imie: string;
    nazwisko: string;
    parentUid?: string | null;
  }>
) {
  if (!children.length) {
    throw new Error("Aplikacja nie zwróciła żadnych dzieci rodziców.");
  }

  await saveMembershipRosterFromAdmin(children);
  const result = await generateMembershipFeesForPeriod(periodMonth, { syncFromApp: false });

  if (!result.totalChildren) {
    throw new Error("Lista uczestników nie zapisała się. Odśwież stronę i spróbuj ponownie.");
  }

  return result;
}

export async function generateMembershipFeesForPeriod(
  periodMonth = currentPeriodMonth(),
  options: { syncFromApp?: boolean; idToken?: string } = {}
) {
  if (!isMembershipPeriodAllowed(periodMonth)) {
    throw new Error(
      `Składki obowiązują od września 2026. Nie można wygenerować składek za ${formatPeriodMonthLabel(periodMonth)}.`
    );
  }

  if (options.syncFromApp !== false) {
    await syncMembershipParticipantsFromApp(options.idToken);
  }

  const participants = await getActiveMembershipParticipantsForFees();
  await alignFeesWithAppParticipants(periodMonth, participants);

  const existing = await listMembershipFeesForPeriod(periodMonth);
  const dueDate = dueDateForPeriod(periodMonth);

  const toCreate = participants
    .filter(
      (participant) => !existing.some((fee) => feeMatchesParticipant(fee, participant))
    )
    .map((participant) => ({
      parent_uid: participant.parent_uid ?? null,
      child_id: participantChildId(participant),
      child_name: participant.child_name,
      child_surname: participant.child_surname,
      participant_id: participant.id,
      period_month: periodMonth,
      amount_grosze: MEMBERSHIP_FEE_GROSZE,
      due_date: dueDate,
      status: "due" as const,
    }));

  const created = await createMembershipFeesBulk(toCreate);

  return {
    periodMonth,
    totalChildren: participants.length,
    alreadyExisting: existing.length,
    created: created.length,
  };
}

async function notifyParentAboutFee(
  fee: MembershipFeeRecord,
  title: string,
  body: string,
  reminderKey: string
) {
  if (!fee.parent_uid) {
    return false;
  }

  const fullKey = `${fee.period_month}_${reminderKey}`;

  if (await hasReminderBeenSent(fee.id, fullKey)) {
    return false;
  }

  await createNotificationRecordsBulk([
    {
      user_uid: fee.parent_uid,
      type: "membership_fee",
      title,
      body,
      link: "/panel-rodzica/skladki",
      channels: ["in_app", "push"],
    },
  ]);

  await sendWebPushToUsers([fee.parent_uid], {
    title,
    body,
    url: "/panel-rodzica/skladki",
  });

  await recordReminderSent(fee.id, fullKey);
  return true;
}

export async function markMembershipFeePaid(
  feeId: string,
  recordedByUid: string,
  options: {
    paidNote?: string | null;
    paymentMethod?: MembershipPaymentMethod;
  } = {}
) {
  const fee = await updateMembershipFeeStatus(feeId, "paid", {
    recordedByUid,
    paidNote: options.paidNote,
    paymentMethod: options.paymentMethod || "cash",
  });

  if (!fee) {
    throw new Error("Nie znaleziono składki.");
  }

  if (fee.parent_uid) {
    const childName = `${fee.child_name} ${fee.child_surname}`.trim();
    const title = "Składka opłacona";
    const body = `${childName} — ${formatPeriodMonthLabel(fee.period_month)} (${formatMembershipAmount(fee.amount_grosze)}).`;

    await createNotificationRecordsBulk([
      {
        user_uid: fee.parent_uid,
        type: "membership_fee",
        title,
        body,
        link: "/panel-rodzica/skladki",
        channels: ["in_app", "push"],
      },
    ]);

    await sendWebPushToUsers([fee.parent_uid], {
      title,
      body,
      url: "/panel-rodzica/skladki",
    });
  }

  return fee;
}

async function listAdminUserUids() {
  const [fromDb, fromFirestore] = await Promise.all([
    listAdminUsersFromDb(),
    fetchAdminUsersFromFirestore(),
  ]);

  return [...new Set([...fromDb, ...fromFirestore].map((user) => user.uid).filter(Boolean))];
}

function parentPaymentNote(method: MembershipPaymentMethod) {
  switch (method) {
    case "blik":
      return "Rodzic opłacił BLIKIEM w aplikacji.";
    case "cash":
      return "Rodzic opłacił gotówką w aplikacji.";
    default:
      return "Rodzic opłacił przelewem w aplikacji.";
  }
}

async function notifyAdminsAboutParentPayment(
  fee: MembershipFeeRecord,
  method: MembershipPaymentMethod
) {
  const reminderKey = `${fee.period_month}_parent_paid_${method}_${Date.now()}`;

  if (await hasReminderBeenSent(fee.id, reminderKey)) {
    return false;
  }

  const adminUids = await listAdminUserUids();

  if (!adminUids.length) {
    return false;
  }

  const methodLabel = membershipPaymentMethodLabel(method);
  const title = `${membershipFeeAdminNotifyLabel(fee)} — ${methodLabel}`;
  const body = `Płatność zapisana na liście opłat (${formatMembershipAmount(fee.amount_grosze)}).`;

  await createNotificationRecordsBulk(
    adminUids.map((user_uid) => ({
      user_uid,
      type: "membership_fee",
      title,
      body,
      link: "/admin/skladki",
      channels: ["in_app", "push"],
    }))
  );

  await sendWebPushToUsers(adminUids, {
    title,
    body,
    url: "/admin/skladki",
  });

  await recordReminderSent(fee.id, reminderKey);
  return true;
}

async function notifyAdminsAboutFamilyReport(
  fees: MembershipFeeRecord[],
  method: MembershipPaymentMethod
) {
  const first = fees[0];

  if (!first) {
    return false;
  }

  const adminUids = await listAdminUserUids();

  if (!adminUids.length) {
    return false;
  }

  const names = fees.map((fee) => `${fee.child_name} ${fee.child_surname}`.trim()).join(", ");
  const amount = fees.reduce((sum, fee) => sum + fee.amount_grosze, 0);
  const title = `Wpłata czeka — ${membershipPaymentMethodLabel(method)}`;
  const body = `${names} — ${formatPeriodMonthLabel(first.period_month)} (${formatMembershipAmount(amount)}).`;

  await createNotificationRecordsBulk(
    adminUids.map((user_uid) => ({
      user_uid,
      type: "membership_fee",
      title,
      body,
      link: "/admin/skladki",
      channels: ["in_app", "push"],
    }))
  );

  await sendWebPushToUsers(adminUids, {
    title,
    body,
    url: "/admin/skladki",
  });

  return true;
}

async function notifyAdminsAboutParentUndo(fee: MembershipFeeRecord) {
  const reminderKey = `${fee.period_month}_parent_undo_${Date.now()}`;

  if (await hasReminderBeenSent(fee.id, reminderKey)) {
    return false;
  }

  const adminUids = await listAdminUserUids();

  if (!adminUids.length) {
    return false;
  }

  const methodLabel = membershipPaymentMethodLabel(fee.payment_method);
  const title = `${membershipFeeAdminNotifyLabel(fee)} — cofnięte`;
  const body = `Rodzic cofnął płatność (${methodLabel}). Składka jest znowu nieopłacona.`;

  await createNotificationRecordsBulk(
    adminUids.map((user_uid) => ({
      user_uid,
      type: "membership_fee",
      title,
      body,
      link: "/admin/skladki",
      channels: ["in_app", "push"],
    }))
  );

  await sendWebPushToUsers(adminUids, {
    title,
    body,
    url: "/admin/skladki",
  });

  await recordReminderSent(fee.id, reminderKey);
  return true;
}

async function recordOpenFeeReport(
  feeId: string,
  parentUid: string,
  method: MembershipPaymentMethod
) {
  const fee = await getMembershipFeeById(feeId);

  if (!fee) {
    throw new Error("Nie znaleziono składki.");
  }

  if (fee.parent_uid !== parentUid) {
    throw new Error("Brak dostępu do tej składki.");
  }

  if (fee.status !== "due" && fee.status !== "overdue") {
    throw new Error("Ta składka jest już rozliczona.");
  }

  if (hasPendingParentPaymentReport(fee)) {
    throw new Error("Ta wpłata już czeka na klub.");
  }

  const reported = await recordParentPaymentReport(feeId, method);

  if (!reported) {
    throw new Error("Nie udało się zgłosić wpłaty.");
  }

  return reported;
}

export async function reportParentMembershipFeePayment(
  feeId: string,
  parentUid: string,
  method: MembershipPaymentMethod
) {
  return reportParentFamilyPayment([feeId], parentUid, method);
}

export async function reportParentFamilyPayment(
  feeIds: string[],
  parentUid: string,
  method: MembershipPaymentMethod
) {
  const uniqueIds = [...new Set(feeIds.map((id) => id.trim()).filter(Boolean))];

  if (!uniqueIds.length) {
    throw new Error("Nie wybrano składek.");
  }

  const fees = [];

  for (const feeId of uniqueIds) {
    fees.push(await recordOpenFeeReport(feeId, parentUid, method));
  }

  const notified = await notifyAdminsAboutFamilyReport(fees, method);

  return { fees, fee: fees[0], notified };
}

export async function cancelParentFamilyPaymentReport(feeIds: string[], parentUid: string) {
  const uniqueIds = [...new Set(feeIds.map((id) => id.trim()).filter(Boolean))];
  const cleared = [];

  for (const feeId of uniqueIds) {
    const fee = await getMembershipFeeById(feeId);

    if (!fee || fee.parent_uid !== parentUid || !hasPendingParentPaymentReport(fee)) {
      throw new Error("Nie można cofnąć tego zgłoszenia.");
    }

    const next = await clearParentPaymentReport(feeId);

    if (!next) {
      throw new Error("Nie udało się cofnąć zgłoszenia.");
    }

    cleared.push(next);
  }

  return cleared;
}

export async function undoParentMembershipFeePayment(feeId: string, parentUid: string) {
  const fee = await getMembershipFeeById(feeId);

  if (!fee) {
    throw new Error("Nie znaleziono składki.");
  }

  if (fee.parent_uid !== parentUid) {
    throw new Error("Brak dostępu do tej składki.");
  }

  if (fee.status !== "paid") {
    throw new Error("Ta składka nie jest opłacona.");
  }

  if (!parentCanUndoOwnMembershipFee(fee, parentUid)) {
    throw new Error("Tej płatności nie cofniesz — oznaczył ją klub.");
  }

  const reverted = await revertMembershipFeePayment(feeId, parentUid);

  if (!reverted) {
    throw new Error("Nie udało się cofnąć płatności.");
  }

  const notified = await notifyAdminsAboutParentUndo(fee);

  return { fee: reverted, notified };
}

export async function confirmParentReportedMembershipFee(feeId: string, recordedByUid: string) {
  const fee = await getMembershipFeeById(feeId);

  if (!fee) {
    throw new Error("Nie znaleziono składki.");
  }

  if (!fee.parent_reported_method) {
    throw new Error("Brak zgłoszenia płatności od rodzica.");
  }

  if (fee.status !== "due" && fee.status !== "overdue") {
    throw new Error("Ta składka nie wymaga potwierdzenia.");
  }

  return markMembershipFeePaid(feeId, recordedByUid, {
    paymentMethod: fee.parent_reported_method,
    paidNote: "Potwierdzone po zgłoszeniu rodzica w aplikacji.",
  });
}

export async function dismissParentReportedMembershipFee(feeId: string) {
  const fee = await getMembershipFeeById(feeId);

  if (!fee) {
    throw new Error("Nie znaleziono składki.");
  }

  if (!fee.parent_reported_method) {
    throw new Error("Brak zgłoszenia do odrzucenia.");
  }

  const cleared = await clearParentPaymentReport(feeId);

  if (!cleared) {
    throw new Error("Nie udało się odrzucić zgłoszenia.");
  }

  return cleared;
}

export async function revertMembershipFeePayment(feeId: string, recordedByUid: string) {
  const existing = await getMembershipFeeById(feeId);

  if (!existing) {
    throw new Error("Nie znaleziono składki.");
  }

  const today = todayDateKey();
  const status: MembershipFeeStatus = existing.due_date < today ? "overdue" : "due";

  await clearParentPaymentReport(feeId);

  return updateMembershipFeeStatus(feeId, status, { recordedByUid });
}

export async function updateMembershipFeeAdminStatus(
  feeId: string,
  status: MembershipFeeStatus,
  recordedByUid: string,
  options: {
    paidNote?: string | null;
    paymentMethod?: MembershipPaymentMethod;
  } = {}
) {
  if (status === "paid") {
    return markMembershipFeePaid(feeId, recordedByUid, options);
  }

  if (status === "due" || status === "overdue") {
    return revertMembershipFeePayment(feeId, recordedByUid);
  }

  const fee = await updateMembershipFeeStatus(feeId, status, { recordedByUid });

  if (!fee) {
    throw new Error("Nie znaleziono składki.");
  }

  return fee;
}

const MEMBERSHIP_FEE_BULK_LIMIT = 300;
const MEMBERSHIP_FEE_BULK_CHUNK = 8;

export type MembershipFeeBulkAction = "paid" | "unpaid";

function isBulkTargetState(status: MembershipFeeStatus, action: MembershipFeeBulkAction) {
  if (action === "paid") {
    return status === "paid";
  }

  return status !== "paid";
}

export async function bulkUpdateMembershipFeesAdmin(
  ids: string[],
  action: MembershipFeeBulkAction,
  recordedByUid: string,
  options: {
    paymentMethod?: MembershipPaymentMethod;
  } = {}
) {
  const uniqueIds = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];

  if (!uniqueIds.length) {
    throw new Error("Nie wybrano żadnej składki.");
  }

  if (uniqueIds.length > MEMBERSHIP_FEE_BULK_LIMIT) {
    throw new Error(`Można zaktualizować najwyżej ${MEMBERSHIP_FEE_BULK_LIMIT} składek naraz.`);
  }

  const paymentMethod = options.paymentMethod || "cash";
  const updated: MembershipFeeRecord[] = [];
  const failures: { id: string; error: string }[] = [];
  let skippedCount = 0;

  for (let index = 0; index < uniqueIds.length; index += MEMBERSHIP_FEE_BULK_CHUNK) {
    const chunk = uniqueIds.slice(index, index + MEMBERSHIP_FEE_BULK_CHUNK);

    await Promise.all(
      chunk.map(async (id) => {
        try {
          const existing = await getMembershipFeeById(id);

          if (!existing) {
            failures.push({ id, error: "Nie znaleziono składki." });
            return;
          }

          if (isBulkTargetState(existing.status, action)) {
            skippedCount += 1;
            return;
          }

          const fee =
            action === "paid"
              ? await updateMembershipFeeAdminStatus(id, "paid", recordedByUid, {
                  paymentMethod,
                })
              : await revertMembershipFeePayment(id, recordedByUid);

          if (!fee) {
            failures.push({ id, error: "Nie znaleziono składki." });
            return;
          }

          updated.push(fee);
        } catch (error) {
          failures.push({
            id,
            error:
              error instanceof Error ? error.message : "Nie udało się zaktualizować składki.",
          });
        }
      })
    );
  }

  return {
    action,
    paymentMethod: action === "paid" ? paymentMethod : null,
    fees: updated,
    updatedCount: updated.length,
    skippedCount,
    failedCount: failures.length,
    failures,
  };
}

type ReminderPlan = {
  key: string | ((fee: MembershipFeeRecord, daysLeft: number) => string);
  title: string;
  body: (fee: MembershipFeeRecord, daysLeft: number) => string;
  match: (daysLeft: number, status: MembershipFeeStatus) => boolean;
};

const REMINDER_PLANS: ReminderPlan[] = [
  {
    key: "upcoming_3d",
    title: "Zbliża się termin składki",
    body: (fee, daysLeft) =>
      `${fee.child_name} ${fee.child_surname} — ${formatPeriodMonthLabel(fee.period_month)} (${formatMembershipAmount(fee.amount_grosze)}). Termin za ${daysLeft} dni (${MEMBERSHIP_FEE_DUE_DAY}.). ${paymentOptionsText()}`,
    match: (daysLeft, status) => status === "due" && daysLeft === 3,
  },
  {
    key: "upcoming_1d",
    title: "Jutro termin składki",
    body: (fee) =>
      `${fee.child_name} ${fee.child_surname} — ${formatPeriodMonthLabel(fee.period_month)} (${formatMembershipAmount(fee.amount_grosze)}). Termin jutro. ${paymentOptionsText()}`,
    match: (daysLeft, status) => status === "due" && daysLeft === 1,
  },
  {
    key: "due_today",
    title: "Dziś termin składki",
    body: (fee) =>
      `${fee.child_name} ${fee.child_surname} — ${formatPeriodMonthLabel(fee.period_month)} (${formatMembershipAmount(fee.amount_grosze)}). Termin płatności upływa dziś. ${paymentOptionsText()}`,
    match: (daysLeft, status) =>
      (status === "due" || status === "overdue") && daysLeft === 0,
  },
  {
    key: (fee, daysLeft) => `overdue_${Math.ceil(Math.abs(daysLeft) / 7)}`,
    title: "Nie opłacono składki członkowskiej",
    body: (fee, daysLeft) =>
      `${fee.child_name} ${fee.child_surname} — ${formatPeriodMonthLabel(fee.period_month)} (${formatMembershipAmount(fee.amount_grosze)}). Składka jest zaległa (${Math.abs(daysLeft)} dni po terminie). Prosimy o pilną wpłatę. ${paymentOptionsText()}`,
    match: (daysLeft, status) => status === "overdue" && daysLeft < 0 && Math.abs(daysLeft) % 7 === 1,
  },
];

export async function runMembershipFeeReminders(options: { periodMonth?: string } = {}) {
  const periodMonth = options.periodMonth || currentPeriodMonth();
  const today = todayDateKey();
  const warsaw = getWarsawCalendarParts();

  if (isMembershipPeriodAllowed(warsaw.periodMonth)) {
    await generateMembershipFeesForPeriod(warsaw.periodMonth);
  }

  await markOverdueFeesForPeriod(periodMonth, today);

  const unpaidFees = await listUnpaidMembershipFees();
  let sent = 0;

  for (const fee of unpaidFees) {
    const daysLeft = daysUntilDue(fee.due_date, today);

    for (const plan of REMINDER_PLANS) {
      if (!plan.match(daysLeft, fee.status)) {
        continue;
      }

      const reminderKey =
        typeof plan.key === "function" ? plan.key(fee, daysLeft) : plan.key;

      const didSend = await notifyParentAboutFee(
        fee,
        plan.title,
        plan.body(fee, daysLeft),
        reminderKey
      );

      if (didSend) {
        sent += 1;
      }
    }
  }

  return {
    periodMonth,
    checked: unpaidFees.length,
    notificationsSent: sent,
    summary: await countMembershipFeesByStatus(periodMonth),
  };
}

export async function getMembershipFeeAdminOverview(
  periodMonth = currentPeriodMonth(),
  idToken?: string
) {
  const payableMonth = getWarsawCalendarParts().periodMonth;
  let syncWarning: string | null = null;

  if (
    isMembershipPeriodAllowed(periodMonth) &&
    (periodMonth === payableMonth || periodMonth === currentPeriodMonth())
  ) {
    try {
      const generated = await generateMembershipFeesForPeriod(periodMonth, { idToken });

      if (generated.totalChildren === 0) {
        syncWarning =
          "Nie znaleziono dzieci przypisanych do rodziców w aplikacji. Lista zostanie pusta, dopóki rodzic nie doda dziecka w swoim panelu.";
      }
    } catch (error) {
      console.error("getMembershipFeeAdminOverview sync:", error);
      syncWarning =
        error instanceof Error ? error.message : "Nie udało się pobrać dzieci z aplikacji.";
    }
  }

  const fees = await listMembershipFeesForPeriod(periodMonth);
  const summary = await countMembershipFeesByStatus(periodMonth);

  return {
    periodMonth,
    periodLabel: formatPeriodMonthLabel(periodMonth),
    summary,
    fees,
    syncWarning,
  };
}

export { membershipFeeTitle, formatPeriodMonthLabel, formatMembershipAmount, membershipFeeAdminNotifyLabel };
