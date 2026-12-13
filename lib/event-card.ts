export type AthletePlace = {
  athleteName: string;
  place?: number | null;
};

export function formatAthletePlaces(results: AthletePlace[]): string | null {
  const lines = results
    .filter((item) => typeof item.place === "number" && item.place > 0)
    .map((item) => `${item.athleteName} — ${item.place}. miejsce`);

  if (!lines.length) {
    return null;
  }

  return lines.join(", ");
}
