import {
  formatTrainingChangeMessage,
  formatTrainingOverviewHint,
  type ParentTrainingOverview,
} from "./parent-training-summary";

export type ParentHomeRow = {
  id: "training" | "fees" | "event";
  kicker: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  attention: boolean;
};

export type ParentHomeEvent = {
  id: string;
  title: string;
  dateLabel: string;
  registeredNames: string[];
};

function feeTitle(count: number) {
  if (count === 1) {
    return "1 składka do zapłaty";
  }

  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} składki do zapłaty`;
  }

  return `${count} składek do zapłaty`;
}

function trainingRow(training: ParentTrainingOverview | null): ParentHomeRow {
  const change = training?.upcomingChange;

  if (change) {
    const cancelled = change.exception.status === "cancelled";

    return {
      id: "training",
      kicker: cancelled ? "Odwołany trening" : "Zmiana treningu",
      title: change.groupLabel,
      description: formatTrainingChangeMessage(change),
      href: "/panel-rodzica/plan",
      cta: "Zobacz plan",
      attention: true,
    };
  }

  if (training?.nextSessionLabel) {
    return {
      id: "training",
      kicker: "Najbliższy trening",
      title: training.nextSessionLabel,
      description: formatTrainingOverviewHint(training),
      href: "/panel-rodzica/plan",
      cta: "Plan",
      attention: false,
    };
  }

  return {
    id: "training",
    kicker: "Treningi",
    title: "Brak planu",
    description: "Uzupełnij grupę dziecka, żeby zobaczyć treningi.",
    href: "/panel-rodzica/moje-dzieci",
    cta: "Moje dzieci",
    attention: true,
  };
}

function feesRow(unpaidFeeCount: number): ParentHomeRow {
  if (unpaidFeeCount > 0) {
    return {
      id: "fees",
      kicker: "Opłaty",
      title: feeTitle(unpaidFeeCount),
      description: "Składki członkowskie czekają na wpłatę.",
      href: "/panel-rodzica/skladki",
      cta: "Opłać",
      attention: true,
    };
  }

  return {
    id: "fees",
    kicker: "Opłaty",
    title: "Wszystko opłacone",
    description: "Brak zaległych składek.",
    href: "/panel-rodzica/skladki",
    cta: "Składki",
    attention: false,
  };
}

function eventRow(nextEvent: ParentHomeEvent | null): ParentHomeRow {
  if (!nextEvent) {
    return {
      id: "event",
      kicker: "Zawody",
      title: "Brak najbliższych startów",
      description: "Terminarz klubu jest pusty.",
      href: "/kalendarz-imprez",
      cta: "Terminarz",
      attention: false,
    };
  }

  if (nextEvent.registeredNames.length > 0) {
    return {
      id: "event",
      kicker: "Najbliższe zawody",
      title: nextEvent.title,
      description: `${nextEvent.dateLabel}. Zgłoszone: ${nextEvent.registeredNames.join(", ")}.`,
      href: `/zawody/${nextEvent.id}`,
      cta: "Szczegóły",
      attention: false,
    };
  }

  return {
    id: "event",
    kicker: "Najbliższe zawody",
    title: nextEvent.title,
    description: `${nextEvent.dateLabel}. Dziecko nie jest jeszcze zgłoszone.`,
    href: `/zawody/${nextEvent.id}`,
    cta: "Zgłoś",
    attention: true,
  };
}

export function buildParentHomeRows(input: {
  training: ParentTrainingOverview | null;
  unpaidFeeCount: number;
  nextEvent: ParentHomeEvent | null;
}): ParentHomeRow[] {
  return [
    trainingRow(input.training),
    feesRow(input.unpaidFeeCount),
    eventRow(input.nextEvent),
  ];
}
