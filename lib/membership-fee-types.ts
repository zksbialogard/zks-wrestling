export const MEMBERSHIP_FEE_GROSZE = 15000;
export const MEMBERSHIP_FEE_DUE_DAY = 10;
export const MEMBERSHIP_FEE_START_MONTH = "2026-09";

export const MEMBERSHIP_FEE_STATUSES = ["due", "paid", "overdue", "waived"] as const;
export type MembershipFeeStatus = (typeof MEMBERSHIP_FEE_STATUSES)[number];

export type MembershipFeeRecord = {
  id: string;
  parent_uid: string | null;
  child_id: string;
  child_name: string;
  child_surname: string;
  period_month: string;
  amount_grosze: number;
  due_date: string;
  status: MembershipFeeStatus;
  payment_method?: string | null;
  parent_reported_method?: "transfer" | "blik" | "cash" | null;
  parent_reported_at?: string | null;
  paid_at?: string | null;
  paid_note?: string | null;
  recorded_by_uid?: string | null;
  participant_id?: string | null;
  created_at: string;
  updated_at: string;
};

export type MembershipFeeInsert = {
  parent_uid?: string | null;
  child_id: string;
  child_name: string;
  child_surname: string;
  period_month: string;
  amount_grosze?: number;
  due_date: string;
  status?: MembershipFeeStatus;
  participant_id?: string | null;
};

export type MembershipParticipantRecord = {
  id: string;
  child_name: string;
  child_surname: string;
  child_id?: string | null;
  parent_uid?: string | null;
  active: boolean;
  source: "manual" | "import" | "app";
  notes?: string | null;
  created_at: string;
  updated_at: string;
};

export type MembershipParticipantInsert = {
  child_name: string;
  child_surname: string;
  child_id?: string | null;
  parent_uid?: string | null;
  active?: boolean;
  source?: "manual" | "import" | "app";
  notes?: string | null;
};

export function isMembershipFeeStatus(value: string): value is MembershipFeeStatus {
  return MEMBERSHIP_FEE_STATUSES.includes(value as MembershipFeeStatus);
}

export function formatMembershipAmount(grosze: number) {
  return `${(grosze / 100).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} zł`;
}

export function formatMembershipPaidAt(value?: string | null) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("pl-PL", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatPeriodMonthLabel(periodMonth: string) {
  const [year, month] = periodMonth.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("pl-PL", {
    month: "long",
    year: "numeric",
  });
}

export function currentPeriodMonth(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function dueDateForPeriod(periodMonth: string, dueDay = MEMBERSHIP_FEE_DUE_DAY) {
  const [year, month] = periodMonth.split("-").map(Number);
  const day = String(dueDay).padStart(2, "0");
  const monthStr = String(month).padStart(2, "0");
  return `${year}-${monthStr}-${day}`;
}

export function membershipFeeStatusLabel(status: MembershipFeeStatus) {
  switch (status) {
    case "paid":
      return "Opłacone";
    case "overdue":
      return "Zaległe";
    case "waived":
      return "Zwolnione";
    default:
      return "Do zapłaty";
  }
}

export function hasPendingParentPaymentReport(
  fee: Pick<MembershipFeeRecord, "status" | "parent_reported_method">
) {
  return (
    (fee.status === "due" || fee.status === "overdue") &&
    Boolean(fee.parent_reported_method)
  );
}

const PARENT_RECORDED_METHODS = ["cash", "transfer", "blik"] as const;

/**
 * Parent undo is limited to their own child's fee with method cash, transfer, or blik.
 * If recorded_by_uid is another person (admin cash or transfer outside the app), undo is blocked.
 * A missing recorder still allows undo, because that row does not say who marked it.
 */
export function parentCanUndoOwnMembershipFee(
  fee: Pick<
    MembershipFeeRecord,
    "status" | "parent_uid" | "recorded_by_uid" | "payment_method"
  >,
  parentUid: string
) {
  if (fee.status !== "paid" || !parentUid || fee.parent_uid !== parentUid) {
    return false;
  }

  if (
    !fee.payment_method ||
    !PARENT_RECORDED_METHODS.includes(
      fee.payment_method as (typeof PARENT_RECORDED_METHODS)[number]
    )
  ) {
    return false;
  }

  if (fee.recorded_by_uid && fee.recorded_by_uid !== parentUid) {
    return false;
  }

  return true;
}

export function membershipFeeTitle(periodMonth: string) {
  return `Składka członkowska — ${formatPeriodMonthLabel(periodMonth)}`;
}

export function periodMonthNameLabel(periodMonth: string) {
  const [year, month] = periodMonth.split("-").map(Number);
  const monthName = new Date(year, month - 1, 1).toLocaleDateString("pl-PL", {
    month: "long",
  });
  return monthName.charAt(0).toUpperCase() + monthName.slice(1);
}

export function paidMembershipFeeLabel(periodMonth: string) {
  return `Opłacone składki za ${periodMonthNameLabel(periodMonth)}`;
}

export function membershipFeeAdminNotifyLabel(
  fee: Pick<MembershipFeeRecord, "child_name" | "child_surname" | "period_month">
) {
  const childName = `${fee.child_name} ${fee.child_surname}`.trim();
  return `${childName} ${periodMonthNameLabel(fee.period_month)}`;
}

export function isMembershipPeriodAllowed(periodMonth: string) {
  return periodMonth >= MEMBERSHIP_FEE_START_MONTH;
}

export function membershipDefaultPeriodMonth(date = new Date()) {
  const current = currentPeriodMonth(date);
  if (current < MEMBERSHIP_FEE_START_MONTH) {
    return MEMBERSHIP_FEE_START_MONTH;
  }
  return current;
}

export function membershipPeriodNotAllowedMessage(periodMonth: string) {
  return `Składki obowiązują od września 2026. Wybrany miesiąc (${formatPeriodMonthLabel(periodMonth)}) jest zbyt wczesny.`;
}

export function getWarsawCalendarParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const parts = Object.fromEntries(
    formatter
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  ) as { year: string; month: string; day: string };

  return {
    ...parts,
    periodMonth: `${parts.year}-${parts.month}`,
  };
}

/** Pierwszy dzień miesiąca wg strefy Europe/Warsaw — wtedy cron generuje składki. */
export function isMembershipAutoGenerateDay(date = new Date()) {
  return getWarsawCalendarParts(date).day === "01";
}
