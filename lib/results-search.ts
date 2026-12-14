function foldText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l");
}

export function searchResultEvents<
  T extends { event_title: string; results: { athlete_name: string }[] },
>(events: T[], query: string) {
  const needle = foldText(query).trim();

  if (needle.length < 2) {
    return events.map((event) => ({ event, matches: [] as string[] }));
  }

  return events.flatMap((event) => {
    const matches = [
      ...new Set(
        event.results
          .map((result) => result.athlete_name)
          .filter((name) => foldText(name).includes(needle))
      ),
    ];

    return matches.length > 0 ? [{ event, matches }] : [];
  });
}
