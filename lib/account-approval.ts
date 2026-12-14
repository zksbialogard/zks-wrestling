export type AccountApproval = "oczekuje" | "zaakceptowane" | "odrzucone";

export function isAccountApproved(akceptacja?: unknown) {
  return akceptacja !== "oczekuje" && akceptacja !== "odrzucone";
}

export function accountNeedsReview(akceptacja?: string | null) {
  return akceptacja === "oczekuje";
}

export function pendingAccountsTitle(count: number) {
  if (count === 1) {
    return "1 nowe konto czeka na akceptację";
  }

  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} nowe konta czekają na akceptację`;
  }

  return `${count} nowych kont czeka na akceptację`;
}
