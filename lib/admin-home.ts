export type AdminHomeRow = {
  id: "registrations" | "fees" | "people";
  kicker: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  attention: boolean;
};

function pendingTitle(count: number) {
  if (count === 1) {
    return "1 zgłoszenie czeka";
  }

  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} zgłoszenia czekają`;
  }

  return `${count} zgłoszeń czeka`;
}

export function buildAdminHomeRows(input: {
  pendingRegistrationCount: number;
  athleteCount: number;
  parentCount: number;
}): AdminHomeRow[] {
  const pending = input.pendingRegistrationCount;

  return [
    {
      id: "registrations",
      kicker: "Zgłoszenia",
      title: pending > 0 ? pendingTitle(pending) : "Brak zgłoszeń do akceptacji",
      description:
        pending > 0
          ? "Rodzice zapisali dzieci na zawody."
          : "Nowe zapisy pojawią się tutaj.",
      href: "/admin/zgloszenia",
      cta: pending > 0 ? "Sprawdź" : "Zgłoszenia",
      attention: pending > 0,
    },
    {
      id: "fees",
      kicker: "Opłaty",
      title: "Składki członkowskie",
      description: "Rozliczenia, import listy i przypomnienia.",
      href: "/admin/skladki",
      cta: "Rozlicz",
      attention: false,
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
