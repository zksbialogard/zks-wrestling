"use client";

import { useState } from "react";
import { Banknote, Coins, Copy, Loader2, QrCode, Smartphone } from "lucide-react";
import { toast } from "sonner";

import { formatMembershipAmount } from "@/lib/membership-fee-types";
import { reportMembershipFeePayment } from "@/lib/membership-fees-client";
import {
  MEMBERSHIP_BANK_ACCOUNT_DISPLAY,
  MEMBERSHIP_BANK_RECIPIENT,
  MEMBERSHIP_BLIK_PHONE,
  MEMBERSHIP_BLIK_PHONE_DISPLAY,
  type MembershipPaymentMethod,
} from "@/lib/membership-payment-config";
import {
  buildBlikPaymentText,
  buildEpcQrImageUrl,
  buildFamilyTransferTitle,
  buildTransferDetails,
  copyText,
} from "@/lib/membership-payment-utils";

type Props = {
  feeIds: string[];
  surname: string;
  periodLabel: string;
  amountGrosze: number;
  onReported?: () => void;
};

function PaymentField({
  label,
  value,
  onCopy,
}: {
  label: string;
  value: string;
  onCopy: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onCopy}
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-zks-gold-mid/20 bg-zks-black/40 px-4 py-3 text-left transition hover:border-zks-gold-mid/50"
    >
      <span className="min-w-0">
        <span className="block text-[10px] uppercase tracking-wide text-zks-gold-mid">{label}</span>
        <span className="mt-1 block break-all text-sm font-medium text-white">{value}</span>
      </span>
      <Copy className="h-4 w-4 shrink-0 text-zks-gold-bright" />
    </button>
  );
}

export default function MembershipPaymentActions({
  feeIds,
  surname,
  periodLabel,
  amountGrosze,
  onReported,
}: Props) {
  const [confirming, setConfirming] = useState<MembershipPaymentMethod | null>(null);
  const [showQr, setShowQr] = useState(false);
  const amountLabel = formatMembershipAmount(amountGrosze);
  const transferTitle = buildFamilyTransferTitle(surname, periodLabel);
  const payload = {
    childName: surname,
    periodLabel,
    amountGrosze,
  };
  const qrUrl = buildEpcQrImageUrl({
    ...payload,
    childName: surname,
  });

  async function handleCopy(label: string, value: string) {
    try {
      await copyText(value);
      toast.success(`${label} skopiowano.`);
    } catch {
      toast.error("Nie udało się skopiować.");
    }
  }

  async function confirmPayment(method: MembershipPaymentMethod) {
    setConfirming(method);

    try {
      await reportMembershipFeePayment(feeIds, method);
      toast.success("Wpłata czeka na potwierdzenie klubu.");
      onReported?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się zgłosić wpłaty.");
    } finally {
      setConfirming(null);
    }
  }

  return (
    <div className="mt-5 space-y-4">
      <div className="grid gap-2">
        <PaymentField
          label="Odbiorca"
          value={MEMBERSHIP_BANK_RECIPIENT}
          onCopy={() => handleCopy("Odbiorcę", MEMBERSHIP_BANK_RECIPIENT)}
        />
        <PaymentField
          label="Numer konta"
          value={MEMBERSHIP_BANK_ACCOUNT_DISPLAY}
          onCopy={() => handleCopy("Numer konta", MEMBERSHIP_BANK_ACCOUNT_DISPLAY)}
        />
        <PaymentField
          label="Kwota"
          value={amountLabel}
          onCopy={() => handleCopy("Kwotę", amountLabel)}
        />
        <PaymentField
          label="Tytuł przelewu"
          value={transferTitle}
          onCopy={() => handleCopy("Tytuł", transferTitle)}
        />
      </div>
      <button
        type="button"
        onClick={() => handleCopy("Dane przelewu", buildTransferDetails(payload))}
        className="zks-btn-outline inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs"
      >
        <Copy className="h-3.5 w-3.5" />
        Kopiuj wszystkie dane
      </button>
      <button
        type="button"
        onClick={() => setShowQr((value) => !value)}
        className="inline-flex items-center gap-2 text-xs text-zks-gold-bright"
      >
        <QrCode className="h-4 w-4" />
        {showQr ? "Ukryj kod QR" : "Pokaż kod QR"}
      </button>
      {showQr ? (
        <div className="flex flex-col items-center gap-2 rounded-xl bg-white p-4">
          <img src={qrUrl} alt="Kod QR przelewu" width={220} height={220} className="rounded-lg" />
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => handleCopy("Numer BLIK", MEMBERSHIP_BLIK_PHONE)}
        className="flex w-full flex-col items-start rounded-xl border border-zks-gold-mid/30 bg-zks-black/40 px-4 py-4 text-left"
      >
        <span className="text-[10px] uppercase tracking-wide text-zks-gold-mid">BLIK na telefon</span>
        <span className="mt-1 font-[family-name:var(--font-heading)] text-3xl font-bold tracking-wide text-white">
          {MEMBERSHIP_BLIK_PHONE_DISPLAY}
        </span>
      </button>
      <button
        type="button"
        onClick={() =>
          handleCopy(
            "Dane BLIK",
            buildBlikPaymentText({ childName: surname, periodLabel, amountGrosze })
          )
        }
        className="text-xs text-zks-gold-bright"
      >
        Kopiuj dane BLIK
      </button>
      <div className="grid gap-2">
        <button
          type="button"
          disabled={Boolean(confirming)}
          onClick={() => void confirmPayment("transfer")}
          className="zks-btn-primary inline-flex w-full items-center justify-center gap-2 px-4 py-3.5 text-xs disabled:opacity-60"
        >
          {confirming === "transfer" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Banknote className="h-4 w-4" />}
          Zapłaciłem przelewem
        </button>
        <button
          type="button"
          disabled={Boolean(confirming)}
          onClick={() => void confirmPayment("blik")}
          className="zks-btn-outline inline-flex w-full items-center justify-center gap-2 px-4 py-3.5 text-xs disabled:opacity-60"
        >
          {confirming === "blik" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />}
          Zapłaciłem BLIK-iem
        </button>
        <button
          type="button"
          disabled={Boolean(confirming)}
          onClick={() => void confirmPayment("cash")}
          className="zks-btn-outline inline-flex w-full items-center justify-center gap-2 px-4 py-3.5 text-xs disabled:opacity-60"
        >
          {confirming === "cash" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Coins className="h-4 w-4" />}
          Zapłaciłem gotówką
        </button>
      </div>
    </div>
  );
}
