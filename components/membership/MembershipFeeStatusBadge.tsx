import {
  membershipFeeStatusLabel,
  type MembershipFeeStatus,
} from "@/lib/membership-fee-types";

type Props = {
  status: MembershipFeeStatus | string;
  size?: "sm" | "md";
};

export default function MembershipFeeStatusBadge({ status, size = "md" }: Props) {
  const normalized = status as MembershipFeeStatus;

  const colorClass =
    normalized === "paid"
      ? "bg-emerald-500/15 text-emerald-400 ring-emerald-500/25"
      : normalized === "overdue"
        ? "bg-red-500/15 text-red-400 ring-red-500/25"
        : normalized === "waived"
          ? "bg-zks-text-muted/10 text-zks-text-muted ring-zks-gold-mid/20"
          : "bg-zks-gold/15 text-zks-gold-bright ring-zks-gold-mid/25";

  const sizeClass =
    size === "sm" ? "px-2.5 py-0.5 text-[10px]" : "px-3 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center rounded-full font-bold uppercase tracking-wide ring-1 ring-inset ${colorClass} ${sizeClass}`}
    >
      {membershipFeeStatusLabel(normalized)}
    </span>
  );
}
