export const MEMBERSHIP_BANK_ACCOUNT_DISPLAY = "97 1090 2646 0000 0001 2074 1834";
export const MEMBERSHIP_BANK_IBAN = "PL97109026460000000120741834";
export const MEMBERSHIP_BANK_RECIPIENT = "ZKS Białogard";
export const MEMBERSHIP_BLIK_PHONE = "790335967";
export const MEMBERSHIP_BLIK_PHONE_DISPLAY = "790 335 967";

export const MEMBERSHIP_PAYMENT_METHODS = ["cash", "transfer", "blik"] as const;
export type MembershipPaymentMethod = (typeof MEMBERSHIP_PAYMENT_METHODS)[number];

export function isMembershipPaymentMethod(value: string): value is MembershipPaymentMethod {
  return MEMBERSHIP_PAYMENT_METHODS.includes(value as MembershipPaymentMethod);
}

export function membershipPaymentMethodLabel(method?: string | null) {
  switch (method) {
    case "cash":
      return "Gotówka";
    case "transfer":
      return "Przelew";
    case "blik":
      return "BLIK";
    default:
      return "—";
  }
}
