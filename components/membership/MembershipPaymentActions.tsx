"use client";

import { useState } from "react";
import { Banknote, Check, Coins, Copy, Loader2, QrCode, Smartphone } from "lucide-react";
import { toast } from "sonner";

import {
  formatMembershipAmount,
  formatPeriodMonthLabel,
  type MembershipFeeRecord,
} from "@/lib/membership-fee-types";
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
  buildTransferDetails,
  buildTransferTitle,
  copyText,
} from "@/lib/membership-payment-utils";

type PayMethod = "transfer" | "blik";

type Props = {
  fee: Pick<
    MembershipFeeRecord,
    "id" | "child_name" | "child_surname" | "period_month" | "amount_grosze"
  >;
  onPaid?: () => void;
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

export default function MembershipPaymentActions({ fee, onPaid }: Props) {
  const [method, setMethod] = useState<PayMethod | null>(null);
  const [confirming, setConfirming] = useState<MembershipPaymentMethod | null>(null);
  const [showQr, setShowQr] = useState(false);

  const childName = `${fee.child_name} ${fee.child_surname}`.trim();
  const periodLabel = formatPeriodMonthLabel(fee.period_month);
  const amountLabel = formatMembershipAmount(fee.amount_grosze);
  const payload = {
    childName,
    periodLabel,
    amountGrosze: fee.amount_grosze,
  };
  const transferTitle = buildTransferTitle(payload);
  const qrUrl = buildEpcQrImageUrl(payload);

  async function handleCopy(label: string, value: string) {
    try {
      await copyText(value);
      toast.success(`${label} skopiowano.`);
    } catch {
      toast.error("Nie udało się skopiować.");
    }
  }

  async function confirmPayment(selected: MembershipPaymentMethod) {
    setConfirming(selected);

    try {
      await reportMembershipFeePayment(fee.id, selected);
      toast.success(
        selected === "blik"
          ? "Zapisano płatność BLIK. Klub dostał powiadomienie."
          : selected === "cash"
            ? "Zapisano płatność gotówką. Klub dostał powiadomienie."
            : "Zapisano przelew. Klub dostał powiadomienie."
      );
      onPaid?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się zapisać płatności.");
    } finally {
      setConfirming(null);
    }
  }

  return (
    <div className="mt-5 space-y-4">
      <p className="text-xs uppercase tracking-wide text-zks-gold-mid">Wybierz sposób płatności</p>

      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={Boolean(confirming)}
          onClick={() => setMethod("transfer")}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-xs disabled:opacity-60 ${
            method === "transfer" ? "zks-btn-primary" : "zks-btn-outline"
          }`}
        >
          <Banknote className="h-4 w-4" />
          Przelew
        </button>
        <button
          type="button"
          disabled={Boolean(confirming)}
          onClick={() => setMethod("blik")}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-xs disabled:opacity-60 ${
            method === "blik" ? "zks-btn-primary" : "zks-btn-outline"
          }`}
        >
          <Smartphone className="h-4 w-4" />
          BLIK
        </button>
      </div>

      <button
        type="button"
        disabled={Boolean(confirming)}
        onClick={() => confirmPayment("cash")}
        className="zks-btn-outline inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-xs disabled:opacity-60"
      >
        {confirming === "cash" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Coins className="h-4 w-4" />
        )}
        Zapłaciłem gotówką
      </button>
      <p className="text-sm text-zks-text-muted">
        Gotówka nie pokazuje konta ani numeru BLIK. Jedno potwierdzenie zapisuje składkę jako
        opłaconą gotówką i wysyła informację do klubu.
      </p>

      {method === "transfer" ? (
        <div className="space-y-3 rounded-2xl border border-zks-gold-mid/20 bg-zks-black/30 p-4">
          <p className="text-sm text-zks-text">
            Skopiuj dane do aplikacji banku. Tytuł zawiera imię dziecka i miesiąc, więc wpłata
            sama trafi na listę.
          </p>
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
            className="inline-flex items-center gap-2 text-xs text-zks-gold-bright transition hover:text-zks-gold"
          >
            <QrCode className="h-4 w-4" />
            {showQr ? "Ukryj kod QR" : "Pokaż kod QR do zeskanowania w banku"}
          </button>
          {showQr ? (
            <div className="flex flex-col items-center gap-2 rounded-xl bg-white p-4">
              <img src={qrUrl} alt="Kod QR przelewu" width={220} height={220} className="rounded-lg" />
              <p className="text-center text-xs text-zinc-600">
                Zeskanuj kod w aplikacji banku. Kwota, konto i tytuł wypełnią się same.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {method === "blik" ? (
        <div className="space-y-3 rounded-2xl border border-zks-gold-mid/20 bg-zks-black/30 p-4">
          <p className="text-sm text-zks-text">
            W aplikacji banku wybierz BLIK na telefon, wklej numer i wpisz kwotę oraz tytuł.
          </p>
          <button
            type="button"
            onClick={() => handleCopy("Numer BLIK", MEMBERSHIP_BLIK_PHONE)}
            className="flex w-full flex-col items-start rounded-xl border border-zks-gold-mid/30 bg-zks-black/40 px-4 py-4 text-left"
          >
            <span className="text-[10px] uppercase tracking-wide text-zks-gold-mid">
              Numer BLIK
            </span>
            <span className="mt-1 font-[family-name:var(--font-heading)] text-3xl font-bold tracking-wide text-white">
              {MEMBERSHIP_BLIK_PHONE_DISPLAY}
            </span>
            <span className="mt-2 inline-flex items-center gap-1.5 text-xs text-zks-gold-bright">
              <Copy className="h-3.5 w-3.5" />
              Kopiuj numer
            </span>
          </button>
          <div className="grid gap-2 sm:grid-cols-2">
            <PaymentField
              label="Kwota"
              value={amountLabel}
              onCopy={() => handleCopy("Kwotę", amountLabel)}
            />
            <PaymentField
              label="Tytuł"
              value={transferTitle}
              onCopy={() => handleCopy("Tytuł", transferTitle)}
            />
          </div>
          <button
            type="button"
            onClick={() => handleCopy("Dane BLIK", buildBlikPaymentText(payload))}
            className="zks-btn-outline inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Kopiuj dane BLIK
          </button>
        </div>
      ) : null}

      {method ? (
        <button
          type="button"
          disabled={Boolean(confirming)}
          onClick={() => confirmPayment(method)}
          className="zks-btn-primary inline-flex w-full items-center justify-center gap-2 px-4 py-3.5 text-xs disabled:opacity-60"
        >
          {confirming === method ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          {method === "blik" ? "Zapłaciłem BLIKIEM" : "Zapłaciłem przelewem"}
        </button>
      ) : (
        <p className="text-sm text-zks-text-muted">
          Po płatności w banku wybierz przelew albo BLIK i potwierdź. Klub zobaczy kto zapłacił i w
          jaki sposób.
        </p>
      )}
    </div>
  );
}
