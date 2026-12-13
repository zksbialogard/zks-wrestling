import { hasPendingParentPaymentReport, type MembershipFeeRecord } from "./membership-fee-types";
import type { MembershipPaymentMethod } from "./membership-payment-config";

type BillFee = Pick<
  MembershipFeeRecord,
  | "id"
  | "child_name"
  | "child_surname"
  | "period_month"
  | "amount_grosze"
  | "status"
  | "parent_reported_method"
  | "parent_uid"
>;

export type FamilyFeeLine = {
  id: string;
  childName: string;
  amountGrosze: number;
  reportedMethod: MembershipPaymentMethod | null;
};

export type FamilyFeeBill = {
  periodMonth: string;
  totalGrosze: number;
  surname: string;
  lines: FamilyFeeLine[];
  payableIds: string[];
  waiting: boolean;
};

export function familySurname(surnames: string[]) {
  return [...new Set(surnames.map((surname) => surname.trim()).filter(Boolean))].join(" ");
}

export function buildFamilyFeeBill(fees: BillFee[]): FamilyFeeBill | null {
  const open = fees.filter((fee) => fee.status === "due" || fee.status === "overdue");

  if (!open.length) {
    return null;
  }

  const periodMonth = [...open].sort((a, b) => a.period_month.localeCompare(b.period_month))[0]
    .period_month;
  const monthFees = open.filter((fee) => fee.period_month === periodMonth);
  const lines: FamilyFeeLine[] = monthFees.map((fee) => ({
    id: fee.id,
    childName: `${fee.child_name} ${fee.child_surname}`.trim(),
    amountGrosze: fee.amount_grosze,
    reportedMethod: hasPendingParentPaymentReport(fee)
      ? (fee.parent_reported_method as MembershipPaymentMethod)
      : null,
  }));
  const payable = lines.filter((line) => !line.reportedMethod);

  return {
    periodMonth,
    totalGrosze: (payable.length ? payable : lines).reduce((sum, line) => sum + line.amountGrosze, 0),
    surname: familySurname(monthFees.map((fee) => fee.child_surname)),
    lines,
    payableIds: payable.map((line) => line.id),
    waiting: payable.length === 0,
  };
}

export type PendingFamilyReport = {
  key: string;
  periodMonth: string;
  method: MembershipPaymentMethod;
  feeIds: string[];
  childNames: string[];
  amountGrosze: number;
};

export function groupPendingFamilyReports(fees: BillFee[]): PendingFamilyReport[] {
  const groups = new Map<string, PendingFamilyReport>();

  for (const fee of fees) {
    if (!hasPendingParentPaymentReport(fee) || !fee.parent_reported_method) {
      continue;
    }

    const method = fee.parent_reported_method as MembershipPaymentMethod;
    const key = `${fee.parent_uid || fee.child_surname}|${fee.period_month}|${method}`;
    const existing = groups.get(key);

    if (existing) {
      existing.feeIds.push(fee.id);
      existing.childNames.push(`${fee.child_name} ${fee.child_surname}`.trim());
      existing.amountGrosze += fee.amount_grosze;
      continue;
    }

    groups.set(key, {
      key,
      periodMonth: fee.period_month,
      method,
      feeIds: [fee.id],
      childNames: [`${fee.child_name} ${fee.child_surname}`.trim()],
      amountGrosze: fee.amount_grosze,
    });
  }

  return [...groups.values()];
}
