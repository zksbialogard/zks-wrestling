import { formatEventDate } from "./event-utils";
import { placeLabel } from "./place-utils";

export type ResultsNewsAthlete = {
  athlete_name: string;
  weight_class?: string | null;
  place?: number | null;
};

export function resultsNewsTitle(eventTitle: string) {
  return `Wyniki: ${eventTitle.trim()}`;
}

export function buildEventResultsNews(input: {
  title: string;
  eventDate?: string | null;
  location?: string | null;
  athletes: ResultsNewsAthlete[];
}) {
  const lines = input.athletes
    .filter((athlete) => athlete.place && athlete.place > 0 && athlete.athlete_name.trim())
    .sort((a, b) => (a.place || 99) - (b.place || 99))
    .map((athlete) => {
      const weight = athlete.weight_class?.trim() ? ` (${athlete.weight_class.trim()} kg)` : "";
      return `• ${athlete.athlete_name.trim()}${weight}: ${placeLabel(athlete.place)}`;
    });

  let intro = `Nasz klub wziął udział w zawodach ${input.title.trim()}`;

  if (input.eventDate) {
    intro += ` (${formatEventDate(input.eventDate)})`;
  }

  if (input.location?.trim()) {
    intro += ` w ${input.location.trim()}`;
  }

  intro += ".";

  const sections = [intro];

  if (lines.length) {
    sections.push("", "Wyniki naszych zawodników:", ...lines);
  }

  sections.push("", "Pełna lista wyników: /zawody/wyniki-zawodow");

  return {
    title: resultsNewsTitle(input.title),
    content: sections.join("\n"),
  };
}
