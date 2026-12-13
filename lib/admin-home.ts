export type AdminHomeRow = {
  id: "event" | "fees" | "people";
  kicker: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  attention: boolean;
};

export type AdminHomeNextEvent = {
  id: string;
  title: string;
  dateLabel: string;
  onListCount: number;
};

export type ReportedFeePreview = {
  id: string;
  name: string;
  amountLabel: string;
  methodLabel: string;
};

export function reportedFeePreviewLine(fee: ReportedFeePreview) {
  return `${fee.name} · ${fee.amountLabel} · ${fee.methodLabel}`;
}

function reportedFeeTitle(count: number) {
  if (count === 1) {
    return "1 wpłata czeka na potwierdzenie";
  }

  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} wpłaty czekają na potwierdzenie`;
  }

  return `${count} wpłat czeka na potwierdzenie`;
}

function onListLabel(count: number) {
  if (count === 1) {
    return "1 dziecko na liście";
  }

  return `${count} dzieci na liście`;
}

export function buildAdminHomeRows(input: {
  nextEvent: AdminHomeNextEvent | null;
  reportedFeeCount: number;
  athleteCount: number;
  parentCount: number;
}): AdminHomeRow[] {
  const nextEvent = input.nextEvent;
  const reported = input.reportedFeeCount;

  return [
    nextEvent
      ? {
          id: "event",
          kicker: "Najbliższe zawody",
          title: nextEvent.title,
          description: `${nextEvent.dateLabel} · ${onListLabel(nextEvent.onListCount)}`,
          href: `/admin/zawody/${nextEvent.id}`,
          cta: "Lista",
          attention: false,
        }
      : {
          id: "event",
          kicker: "Najbliższe zawody",
          title: "Brak najbliższych zawodów",
          description: "Gdy dodasz start, lista dzieci pojawi się przy tych zawodach.",
          href: "/admin/zawody",
          cta: "Zawody",
          attention: false,
        },
    {
      id: "fees",
      kicker: "Opłaty",
      title: reported > 0 ? reportedFeeTitle(reported) : "Składki członkowskie",
      description:
        reported > 0
          ? "Rodzice zgłosili przelew albo BLIK."
          : "Rozliczenia na sali i lista miesiąca.",
      href: "/admin/skladki",
      cta: reported > 0 ? "Potwierdź" : "Rozlicz",
      attention: reported > 0,
    },
    {
      id: "people",
      kicker: "Ludzie",
      title: `${input.athleteCount} zawodników, ${input.parentCount} rodziców`,
      description: "Konta i profile dzieci.",
      href: "/admin/ludzie",
      cta: "Otwórz",
      attention: false,
    },
  ];
}
