export type DailyVisitEntry = {
  date: string;
  dateLabel: string;
  count: number;
  isToday: boolean;
};

export function todayDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDailyVisitLabel(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
  });
}

export function buildDailyVisitHistory(
  dailyCounts: Record<string, number>,
  days = 7
): DailyVisitEntry[] {
  const today = todayDateKey();
  const history: DailyVisitEntry[] = [];

  for (let offset = 0; offset < days; offset += 1) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - offset);
    const key = todayDateKey(date);

    history.push({
      date: key,
      dateLabel: formatDailyVisitLabel(key),
      count: dailyCounts[key] ?? 0,
      isToday: key === today,
    });
  }

  return history;
}

export function parseDailyCountsField(
  fields:
    | Record<
        string,
        {
          integerValue?: string;
          mapValue?: {
            fields?: Record<string, { integerValue?: string }>;
          };
        }
      >
    | undefined
): Record<string, number> {
  const raw = fields?.dailyCounts?.mapValue?.fields;

  if (!raw) {
    return {};
  }

  const dailyCounts: Record<string, number> = {};

  for (const [date, value] of Object.entries(raw)) {
    if (value.integerValue !== undefined) {
      dailyCounts[date] = Number(value.integerValue);
    }
  }

  return dailyCounts;
}
