import {
  MEMBERSHIP_BANK_ACCOUNT_DISPLAY,
  MEMBERSHIP_BANK_IBAN,
  MEMBERSHIP_BANK_RECIPIENT,
  MEMBERSHIP_BLIK_PHONE,
  MEMBERSHIP_BLIK_PHONE_DISPLAY,
} from "./membership-payment-config";
import { formatMembershipAmount } from "./membership-fee-types";

type TransferPayload = {
  childName: string;
  periodLabel: string;
  amountGrosze: number;
};

function normalizeAscii(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, "")
    .trim();
}

export function buildTransferTitle({ childName, periodLabel }: TransferPayload) {
  return normalizeAscii(`Skladka ${childName} ${periodLabel}`).slice(0, 140);
}

export function buildFamilyTransferTitle(surname: string, periodLabel: string) {
  return normalizeAscii(`Skladka ${surname} ${periodLabel}`).slice(0, 140);
}

export function buildTransferDetails(payload: TransferPayload) {
  const amount = formatMembershipAmount(payload.amountGrosze);
  const title = buildTransferTitle(payload);

  return [
    `Odbiorca: ${MEMBERSHIP_BANK_RECIPIENT}`,
    `Nr konta: ${MEMBERSHIP_BANK_ACCOUNT_DISPLAY}`,
    `IBAN: ${MEMBERSHIP_BANK_IBAN}`,
    `Kwota: ${amount}`,
    `Tytuł: ${title}`,
  ].join("\n");
}

export function buildEpcQrPayload(payload: TransferPayload) {
  const amount = (payload.amountGrosze / 100).toFixed(2);
  const title = buildTransferTitle(payload);

  return [
    "BCD",
    "002",
    "1",
    "SCT",
    "",
    normalizeAscii(MEMBERSHIP_BANK_RECIPIENT).slice(0, 70),
    MEMBERSHIP_BANK_IBAN,
    `PLN${amount}`,
    "",
    title,
  ].join("\n");
}

export function buildEpcQrImageUrl(payload: TransferPayload) {
  const data = encodeURIComponent(buildEpcQrPayload(payload));
  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=12&data=${data}`;
}

export function buildBlikPaymentText(payload: TransferPayload) {
  const amount = formatMembershipAmount(payload.amountGrosze);
  return `BLIK na telefon ${MEMBERSHIP_BLIK_PHONE_DISPLAY}, kwota ${amount}, tytuł: ${buildTransferTitle(payload)}`;
}

export function buildBlikDialUrl() {
  return `tel:${MEMBERSHIP_BLIK_PHONE}`;
}

export async function copyText(value: string) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  throw new Error("Kopiowanie nie jest dostępne w tej przeglądarce.");
}

export async function sharePaymentText(title: string, text: string) {
  if (typeof navigator !== "undefined" && navigator.share) {
    await navigator.share({ title, text });
    return true;
  }

  return false;
}

export {
  MEMBERSHIP_BANK_ACCOUNT_DISPLAY,
  MEMBERSHIP_BANK_IBAN,
  MEMBERSHIP_BANK_RECIPIENT,
  MEMBERSHIP_BLIK_PHONE,
  MEMBERSHIP_BLIK_PHONE_DISPLAY,
};
