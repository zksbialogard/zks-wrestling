import { normalizeAthleteNameFromFacebook, isValidAthleteName, isNonAthleteName } from "./athlete-name-utils";
import { formatEventDateRange } from "./event-utils";
import type { FacebookPost, ParsedFacebookResult } from "./facebook-results-types";

const RESULT_KEYWORDS =
  /\b(wynik|wyniki|zawod|zawody|medal|mistrzostw|olimpiad|turniej|zapas|krążek|podium|puchar|memoriał|memorial)\b/i;

const MONTHS: Record<string, number> = {
  stycznia: 1,
  lutego: 2,
  marca: 3,
  kwietnia: 4,
  maja: 5,
  czerwca: 6,
  lipca: 7,
  sierpnia: 8,
  września: 9,
  października: 10,
  listopada: 11,
  grudnia: 12,
};

const MEDAL_PLACE: Record<string, number> = {
  złoto: 1,
  złoty: 1,
  złotą: 1,
  złote: 1,
  srebro: 2,
  srebrny: 2,
  srebrną: 2,
  srebrne: 2,
  brąz: 3,
  brązowy: 3,
  brązową: 3,
  brązowe: 3,
};

const ROMAN_PLACE: Record<string, number> = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10,
  xi: 11,
  xii: 12,
  xiii: 13,
  xiv: 14,
  xv: 15,
};

const NAME_PATTERN =
  "([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(?:-[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+)?\\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+)";

export function isResultPost(message: string) {
  return RESULT_KEYWORDS.test(message);
}

export function postPublishedDate(post: Pick<FacebookPost, "created_time">) {
  const date = new Date(post.created_time);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function extractYearFromPost(post: FacebookPost) {
  const published = postPublishedDate(post);
  if (published) {
    return Number(published.slice(0, 4));
  }

  const messageYear = post.message?.match(/\b(20\d{2})\b/)?.[1];
  return messageYear ? Number(messageYear) : new Date().getFullYear();
}

export function extractEventDate(message: string, fallbackIso: string) {
  const crossMonthRange = message.match(
    /(\d{1,2})\.(\d{1,2})[–-](\d{1,2})\.(\d{1,2})\.(20\d{2})/
  );

  if (crossMonthRange) {
    return formatDate(
      Number(crossMonthRange[5]),
      Number(crossMonthRange[2]),
      Number(crossMonthRange[1])
    );
  }

  const dottedRange = message.match(/(\d{1,2})[–-](\d{1,2})\.(\d{1,2})\.(20\d{2})/);

  if (dottedRange) {
    return formatDate(
      Number(dottedRange[4]),
      Number(dottedRange[3]),
      Number(dottedRange[1])
    );
  }

  const dottedSingle = message.match(/(\d{1,2})\.(\d{1,2})\.(20\d{2})/);

  if (dottedSingle) {
    return formatDate(
      Number(dottedSingle[3]),
      Number(dottedSingle[2]),
      Number(dottedSingle[1])
    );
  }

  const rangeMatch = message.match(
    /(\d{1,2})[–-](\d{1,2})\.?\s*(\d{1,2})?\s*(stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)(?:\s+(20\d{2}))?/i
  );

  if (rangeMatch) {
    const day = Number(rangeMatch[1]);
    const month = MONTHS[rangeMatch[4].toLowerCase()];
    const year = rangeMatch[5] ? Number(rangeMatch[5]) : new Date(fallbackIso).getUTCFullYear();
    return formatDate(year, month, day);
  }

  const singleMatch = message.match(
    /(\d{1,2})\s+(stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)(?:\s+(20\d{2}))?/i
  );

  if (singleMatch) {
    const day = Number(singleMatch[1]);
    const month = MONTHS[singleMatch[2].toLowerCase()];
    const year = singleMatch[3] ? Number(singleMatch[3]) : new Date(fallbackIso).getUTCFullYear();
    return formatDate(year, month, day);
  }

  return fallbackIso.slice(0, 10);
}

export type CompetitionSchedule = {
  start: string;
  end: string;
  label: string;
  explicit: boolean;
};

export function competitionScheduleFromMessage(
  message: string,
  fallbackIso: string
): CompetitionSchedule {
  const fallback = fallbackIso.slice(0, 10);

  const crossMonthRange = message.match(
    /(\d{1,2})\.(\d{1,2})[–-](\d{1,2})\.(\d{1,2})\.(20\d{2})/
  );
  if (crossMonthRange) {
    return scheduleFromDates(
      formatDate(Number(crossMonthRange[5]), Number(crossMonthRange[2]), Number(crossMonthRange[1])),
      formatDate(Number(crossMonthRange[5]), Number(crossMonthRange[4]), Number(crossMonthRange[3]))
    );
  }

  const dottedRange = message.match(/(\d{1,2})[–-](\d{1,2})\.(\d{1,2})\.(20\d{2})/);
  if (dottedRange) {
    const year = Number(dottedRange[4]);
    const month = Number(dottedRange[3]);
    return scheduleFromDates(
      formatDate(year, month, Number(dottedRange[1])),
      formatDate(year, month, Number(dottedRange[2]))
    );
  }

  const dottedSingle = message.match(/(\d{1,2})\.(\d{1,2})\.(20\d{2})/);
  if (dottedSingle) {
    const day = formatDate(
      Number(dottedSingle[3]),
      Number(dottedSingle[2]),
      Number(dottedSingle[1])
    );
    return scheduleFromDates(day, day);
  }

  const rangeMatch = message.match(
    /(\d{1,2})[–-](\d{1,2})\.?\s*(stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)(?:\s+(20\d{2}))?/i
  );
  if (rangeMatch) {
    const month = MONTHS[rangeMatch[3].toLowerCase()];
    const year = rangeMatch[4] ? Number(rangeMatch[4]) : Number(fallback.slice(0, 4));
    return scheduleFromDates(
      formatDate(year, month, Number(rangeMatch[1])),
      formatDate(year, month, Number(rangeMatch[2]))
    );
  }

  const singleMatch = message.match(
    /(\d{1,2})\s+(stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)(?:\s+(20\d{2}))?/i
  );
  if (singleMatch) {
    const month = MONTHS[singleMatch[2].toLowerCase()];
    const year = singleMatch[3] ? Number(singleMatch[3]) : Number(fallback.slice(0, 4));
    const day = formatDate(year, month, Number(singleMatch[1]));
    return scheduleFromDates(day, day);
  }

  return scheduleFromDates(fallback, fallback, false);
}

function scheduleFromDates(start: string, end: string, explicit = true): CompetitionSchedule {
  const first = start <= end ? start : end;
  const last = start <= end ? end : start;

  return {
    start: first,
    end: last,
    label: formatEventDateRange(first, last),
    explicit,
  };
}

export function newsCreatedAtFromDateKey(dateKey: string) {
  return `${dateKey.slice(0, 10)}T12:00:00.000Z`;
}

const TITLE_NOISE =
  /(?<![\p{L}])(braliśmy|wracamy|dziękujemy|dziekujemy|wspierają|udział|za nami|wieści|wiadomo|rozpoczynamy|trzymajcie|już za|juz za|sezon jesien)(?![\p{L}])/iu;

const NOT_A_PLACE =
  /^(zapaśnicz|europ|turniej|zagranicz|polsk|finał|final|grup|styl|kategor|mistrz|puchar|olimpiad|zawod|skład|kadr|sezon|weekend|kraj|jedn|mocn|dalec|rodzin|międzynar|miedzynar|ogólnopol|ogolnopol|wojewódz|wojewodz)/i;

export function extractEventTitle(message: string) {
  const candidates: string[] = [];
  const lines = message
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const cleaned = cleanEventTitle(line);
    if (!cleaned || cleaned.length > 110 || TITLE_NOISE.test(cleaned)) continue;
    if (/mistrzostw|olimpiad|turniej|memoriał|memorial|gala zapas|puchar|\bopen\b/i.test(cleaned)) {
      candidates.push(cleaned);
    }
  }

  const openName = extractOpenName(message);
  if (openName) {
    candidates.push(openName);
  }

  for (const line of lines) {
    const phrase = eventPhrase(line);
    if (phrase.length >= 8 && phrase.length <= 110 && !TITLE_NOISE.test(phrase)) {
      candidates.push(phrase);
    }
  }

  const unique = [...new Set(candidates)];
  if (!unique.length) {
    return (cleanEventTitle(lines[0] || "") || "Zawody").slice(0, 90);
  }

  return unique.sort((left, right) => {
    const score = scoreExtractedTitle(right) - scoreExtractedTitle(left);
    if (score !== 0) return score;
    if (left.includes(right) && left.length > right.length) return -1;
    if (right.includes(left) && right.length > left.length) return 1;
    return left.length - right.length;
  })[0];
}

function extractOpenName(message: string) {
  const index = message.search(/\bOpen\b/u);
  if (index < 0) return "";

  const before = message.slice(0, index).trim().split(/\s+/);
  const words: string[] = [];

  for (let cursor = before.length - 1; cursor >= 0 && words.length < 3; cursor -= 1) {
    const word = before[cursor]?.replace(/[^\p{L}]/gu, "") || "";
    if (!/^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(word) || NOT_A_PLACE.test(word)) break;
    words.unshift(word);
  }

  return words.length ? `${words.join(" ")} Open` : "";
}

function eventPhrase(line: string) {
  const words = cleanEventTitle(line).split(/\s+/).filter(Boolean);
  const index = words.findIndex((word) =>
    /^(mistrzostw|turniej|puchar|memoriał|memorial|olimpiad)/i.test(word.replace(/[^\p{L}]/gu, ""))
  );
  if (index < 0) return "";

  let from = index;
  for (let cursor = index - 1; cursor >= Math.max(0, index - 4); cursor -= 1) {
    const word = words[cursor].replace(/[^\p{L}]/gu, "");
    if (
      /^[IVXLC]+$/i.test(word) ||
      /^(międzynarodow|miedzynarodow|ogólnopolsk|ogolnopolsk|międzywojewódz|miedzywojewodz|wojewódz|wojewodz|otwart)/i.test(
        word
      )
    ) {
      from = cursor;
      continue;
    }
    break;
  }

  const tail: string[] = [];
  for (let cursor = index + 1; cursor < words.length && tail.length < 6; cursor += 1) {
    const plain = words[cursor].replace(/[^\p{L}]/gu, "");
    if (TITLE_NOISE.test(plain) || /^(gdzie|który|która|które|za|nasz|nasza|nasze)$/i.test(plain)) {
      break;
    }
    tail.push(words[cursor].replace(/[.,]+$/g, ""));
  }

  return [...words.slice(from, index + 1), ...tail].join(" ").replace(/[.,]+$/g, "");
}

function cleanEventTitle(value: string) {
  return value
    .replace(/[❗️🏆🥇🥈🥉🟢]+/g, " ")
    .replace(/\s+(udział|braliśmy|wracamy|gdzie|który|wzięło|wzięli|wzięła)(?![\p{L}])[\s\S]*$/iu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreExtractedTitle(title: string) {
  let score = 0;
  if (title.length <= 80) score += 4;
  if (/^[IVXLC]+\s/.test(title)) score += 3;
  if (/\bOpen\b/.test(title)) score += 5;
  if (/mistrzostw|turniej|puchar|memoriał|olimpiad/i.test(title)) score += 2;
  if (TITLE_NOISE.test(title)) score -= 8;
  return score;
}

export function extractLocation(message: string) {
  const intro = message.split(/\n\s*\n/)[0] || message;
  const pattern =
    /(?<![\p{L}])(?:w|we)\s+(?:[a-ząćęłńóśźż]+\s+){0,2}([A-ZĄĆĘŁŃÓŚŹŻ][\p{L}]+)/gu;
  const places: string[] = [];

  for (const match of intro.matchAll(pattern)) {
    const city = match[1];
    if (NOT_A_PLACE.test(city)) continue;
    places.push(city);
  }

  if (places[0]) {
    return places[0];
  }

  const dated = intro.match(/([A-ZĄĆĘŁŃÓŚŹŻ][\p{L}]+)\s+\d{1,2}[.–-]\d{1,2}\.\d{1,2}\./u);
  return dated?.[1] || "";
}

export function extractClubPlace(message: string): number | null {
  const teamWin = message.match(
    /wygrywamy\s+klasyfikacj[ęe]\s+drużynow[ąa]|wygrywamy\s+drużynow[oa]/i
  );

  if (teamWin) {
    return 1;
  }

  const teamPlace = message.match(
    /klasyfikacja\s+drużynowa[\s\S]{0,120}?i\s+miejsce\s+([A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźż-]+)/i
  );

  if (teamPlace) {
    return 1;
  }

  const romanPlace = message.match(
    /(?:zajęliśmy|zajęli|wygraliśmy|zajmuje|zajmujemy)[^a-ząćęłńóśźż]{0,8}([IVX]+)\s+miejsce\s+drużynow|drużynowo\s+zajmujemy\s+([IVX]+)\s+miejsce/i
  );

  if (romanPlace) {
    const token = (romanPlace[1] || romanPlace[2] || "").toLowerCase();
    return ROMAN_PLACE[token] || null;
  }

  return null;
}

type PatternSpec = {
  regex: RegExp;
  placeFromMatch: (match: RegExpMatchArray) => number;
  nameGroup: number;
};

export function parseResultsFromMessage(message: string): ParsedFacebookResult[] {
  const text = stripAcknowledgmentBlocks(normalizeResultMessage(message));
  const results: ParsedFacebookResult[] = [];
  const seen = new Set<string>();

  const patterns: PatternSpec[] = [
    {
      regex: new RegExp(
        `(złot[oyąe]|srebrn[ayąe]|brązow[ayąe])\\s+(?:medal|krążek)\\s+wywalczy(?:ł|ła)\\s+${NAME_PATTERN}`,
        "giu"
      ),
      placeFromMatch: (match) => MEDAL_PLACE[match[1].toLowerCase()] || 0,
      nameGroup: 2,
    },
    {
      regex: new RegExp(
        `(złot[oyąe]|srebrn[ayąe]|brązow[ayąe])\\s+krążek\\s+wywalczy(?:ł|ła)\\s+${NAME_PATTERN}`,
        "giu"
      ),
      placeFromMatch: (match) => MEDAL_PLACE[match[1].toLowerCase()] || 0,
      nameGroup: 2,
    },
    {
      regex: new RegExp(`(złoto|srebro|brąz)\\s*\\|\\s*${NAME_PATTERN}`, "giu"),
      placeFromMatch: (match) => MEDAL_PLACE[match[1].toLowerCase()] || 0,
      nameGroup: 2,
    },
    {
      regex: new RegExp(
        `(\\d+)\\.\\s*miejsce(?:\\s+zajęł[ao]|\\s+zajął[ao]|\\s+zajęli)?\\s*${NAME_PATTERN}`,
        "giu"
      ),
      placeFromMatch: (match) => Number(match[1]),
      nameGroup: 2,
    },
    {
      regex: new RegExp(`(\\d+)\\.\\s*miejsce\\s*\\|\\s*${NAME_PATTERN}`, "giu"),
      placeFromMatch: (match) => Number(match[1]),
      nameGroup: 2,
    },
    {
      regex: new RegExp(
        `(złot[oyąe]|srebrn[ayąe]|brązow[ayąe])\\s+medal\\s+zdoby(?:ł|ła|li)\\s+${NAME_PATTERN}`,
        "giu"
      ),
      placeFromMatch: (match) => MEDAL_PLACE[match[1].toLowerCase()] || 0,
      nameGroup: 2,
    },
    {
      regex: new RegExp(
        `${NAME_PATTERN}\\s+zajmuje\\s+([IVX]+|\\d+)\\.?\\s*miejsce`,
        "giu"
      ),
      placeFromMatch: (match) => parsePlaceToken(match[2]),
      nameGroup: 1,
    },
    {
      regex: new RegExp(
        `${NAME_PATTERN}[^\\n]{0,160}?zdoby(?:ł|ła|li)\\s+(złot[oyąe]|srebrn[ayąe]|brązow[ayąe])\\s+medal`,
        "giu"
      ),
      placeFromMatch: (match) => MEDAL_PLACE[match[2].toLowerCase()] || 0,
      nameGroup: 1,
    },
    {
      regex: new RegExp(
        `${NAME_PATTERN}[^\\n]{0,160}?zajęł[ao]\\s+([IVX]+|\\d+)\\.?\\s*miejsce`,
        "giu"
      ),
      placeFromMatch: (match) => parsePlaceToken(match[2]),
      nameGroup: 1,
    },
    {
      regex: new RegExp(
        `${NAME_PATTERN}[^\\n]{0,180}?zajmując(?:\\s+[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+){0,3}\\s+([IVX]+|\\d+)\\.?\\s*miejsc`,
        "giu"
      ),
      placeFromMatch: (match) => parsePlaceToken(match[2]),
      nameGroup: 1,
    },
    {
      regex: new RegExp(
        `zwyciężył[ao]?\\s+${NAME_PATTERN}(?:[^\\n]{0,80}?(?:do|kat\\.?)\\s*(\\d+)\\s*kg)?`,
        "giu"
      ),
      placeFromMatch: () => 1,
      nameGroup: 1,
    },
    {
      regex: new RegExp(
        `(i|ii|iii|iv|v|vi|vii|viii|ix|x)\\s+miejsca?\\s+zajęli:?\\s*${NAME_PATTERN}`,
        "giu"
      ),
      placeFromMatch: (match) => ROMAN_PLACE[match[1].toLowerCase()] || 0,
      nameGroup: 2,
    },
    {
      regex: new RegExp(
        `ponadto\\s*:?\\s*${NAME_PATTERN}\\s+([IVX]+|\\d+)\\.?\\s*miejsce`,
        "giu"
      ),
      placeFromMatch: (match) => parsePlaceToken(match[2]),
      nameGroup: 1,
    },
    {
      regex: new RegExp(
        `(złot\\w*|srebrn\\w*|brązow\\w*)\\s+medal\\w*[\\s\\S]{0,120}?zdobywa\\s+${NAME_PATTERN}`,
        "giu"
      ),
      placeFromMatch: (match) => MEDAL_PLACE[match[1].toLowerCase()] || medalPlaceFromWord(match[1]),
      nameGroup: 2,
    },
    {
      regex: new RegExp(`v-?ce\\s+mistrz\\w*\\s+(?:polski\\s+)?zostaje\\s+${NAME_PATTERN}`, "giu"),
      placeFromMatch: () => 2,
      nameGroup: 1,
    },
    {
      regex: new RegExp(`(?<!v-?ce\\s)mistrz\\w*\\s+polski\\s+zostaje\\s+${NAME_PATTERN}`, "giu"),
      placeFromMatch: () => 1,
      nameGroup: 1,
    },
  ];

  for (const { regex, placeFromMatch, nameGroup } of patterns) {
    for (const match of text.matchAll(regex)) {
      const place = placeFromMatch(match);
      const athleteName = normalizeAthleteName(match[nameGroup] || "");

      if (!place || !athleteName || isIgnoredAthleteName(athleteName) || !isValidAthleteName(athleteName)) continue;

      const weightClass = extractWeightClass(match[0]);
      const style = extractStyle(match[0]);
      const key = `${athleteName}::${place}::${style}`;

      if (seen.has(key)) continue;
      seen.add(key);

      results.push({
        athlete_name: athleteName,
        place,
        weight_class: weightClass,
        style,
      });
    }
  }

  results.push(...parseEmojiMedalLines(message, seen));
  results.push(...parseMedalEmojiProse(message, seen));
  results.push(...parseMedalListSections(text, seen));
  results.push(...parseInlinePlaceLines(text, seen));

  return results;
}

function medalPlaceFromWord(word: string) {
  const value = word.toLowerCase();
  if (value.startsWith("złot") || value.startsWith("zlot")) return 1;
  if (value.startsWith("srebr")) return 2;
  if (value.startsWith("brąz") || value.startsWith("braz")) return 3;
  return 0;
}

function rememberResult(
  results: ParsedFacebookResult[],
  seen: Set<string>,
  athleteName: string,
  place: number,
  fragment: string
) {
  const name = normalizeAthleteName(athleteName);
  if (!place || !name || isIgnoredAthleteName(name) || !isValidAthleteName(name)) return;

  const key = `${name}::${place}::`;
  if (seen.has(key)) return;
  seen.add(key);
  results.push({
    athlete_name: name,
    place,
    weight_class: extractWeightClass(fragment),
    style: extractStyle(fragment),
  });
}

function parseEmojiMedalLines(message: string, seen: Set<string>) {
  const results: ParsedFacebookResult[] = [];
  const lines = message.split(/\n+/);
  let sectionPlace = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      sectionPlace = 0;
      continue;
    }

    const emoji = line.match(/^(🥇|🥈|🥉)\s*(.+)$/u);
    if (emoji) {
      const place = emoji[1] === "🥇" ? 1 : emoji[1] === "🥈" ? 2 : 3;
      sectionPlace = place;
      for (const name of extractNamesFromLine(emoji[2])) {
        rememberResult(results, seen, name, place, line);
      }
      continue;
    }

    const romanHeader = line.match(/^([IVX]{1,4})\s+miejsc/i);
    if (romanHeader) {
      sectionPlace = ROMAN_PLACE[romanHeader[1].toLowerCase()] || 0;
      continue;
    }

    if (
      /dziękuj|dziekuj|wspieraj|podziękow|podziekow|burmistrz|starost/i.test(line)
    ) {
      sectionPlace = 0;
      continue;
    }

    if (!sectionPlace) continue;

    const names = extractNamesFromLine(line);
    if (names.length !== 1) {
      sectionPlace = 0;
      continue;
    }

    rememberResult(results, seen, names[0], sectionPlace, line);
  }

  return results;
}

function emojiMedalPlace(token: string) {
  if (token.includes("🥇")) return 1;
  if (token.includes("🥈")) return 2;
  if (token.includes("🥉")) return 3;
  return 0;
}

function parseMedalEmojiProse(message: string, seen: Set<string>) {
  const results: ParsedFacebookResult[] = [];
  const patterns: Array<{ regex: RegExp; place: (match: RegExpMatchArray) => number; nameGroup: number }> = [
    {
      regex: new RegExp(`${NAME_PATTERN}\\s+zdobywa\\s+((?:🥇|🥈|🥉)+)[^\\n]{0,80}`, "giu"),
      place: (match) => emojiMedalPlace(match[2] || ""),
      nameGroup: 1,
    },
    {
      regex: new RegExp(`${NAME_PATTERN}\\s+wywalczy(?:ł|ła)\\s+((?:🥇|🥈|🥉)+)[^\\n]{0,80}`, "giu"),
      place: (match) => emojiMedalPlace(match[2] || ""),
      nameGroup: 1,
    },
    {
      regex: new RegExp(`((?:🥇|🥈|🥉)+)\\s*medal[\\s\\S]{0,140}?za sprawą\\s+${NAME_PATTERN}`, "giu"),
      place: (match) => emojiMedalPlace(match[1] || ""),
      nameGroup: 2,
    },
  ];

  for (const { regex, place, nameGroup } of patterns) {
    for (const match of message.matchAll(regex)) {
      rememberResult(results, seen, match[nameGroup] || "", place(match), match[0]);
    }
  }

  return results;
}

function parseMedalListSections(text: string, seen: Set<string>) {
  const results: ParsedFacebookResult[] = [];
  const sections: Array<{ place: number; header: RegExp }> = [
    { place: 1, header: /złot[eoyą]?\s+medal[eoyą]?\s+zdobyli/i },
    { place: 2, header: /srebrn[ayąe]?\s+medal[eoyą]?\s+zdobyli/i },
    { place: 3, header: /brązow[ayąe]?\s+medal[eoyą]?\s+zdobyli/i },
    { place: 1, header: /i\s+miejsca?\s+zajęli/i },
    { place: 2, header: /ii\s+miejsca?\s+zajęli/i },
    { place: 3, header: /iii\s+miejsca?\s+zajęli/i },
  ];

  const lines = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  let currentPlace = 0;

  for (const line of lines) {
    const section = sections.find((item) => item.header.test(line));
    if (section) {
      currentPlace = section.place;
      continue;
    }

    if (/podziękow|dziękuj|burmistrz|starost|wicestarost|zastępca|zastepca|gratulacj|oficjal|sponsor|patron|partner|fundac|fundusz|organizator|kurator|osir|mosir|federac|związek|zwiazek|wsparc|wspier|urząd|starostwo|samorząd|dotac|grant|hotel|media|marki/i.test(line)) {
      currentPlace = 0;
      continue;
    }

    if (!currentPlace) continue;

    if (!/(kg|styl|woln|klasyczn|medal|miejsce|\d+\.|\-|•|\*)/i.test(line) && extractNamesFromLine(line).length === 0) {
      continue;
    }

    const names = extractNamesFromLine(line);
    for (const name of names) {
      const key = `${name}::${currentPlace}::`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({
        athlete_name: name,
        place: currentPlace,
        weight_class: extractWeightClass(line),
        style: extractStyle(line),
      });
    }
  }

  return results;
}

function parseInlinePlaceLines(text: string, seen: Set<string>) {
  const results: ParsedFacebookResult[] = [];
  const linePattern = new RegExp(
    `^${NAME_PATTERN}\\s+([IVX]+|\\d+)\\.?\\s*miejsce`,
    "gimu"
  );

  for (const line of text.split(/\n+/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    for (const match of trimmed.matchAll(linePattern)) {
      const athleteName = normalizeAthleteName(match[1] || "");
      const place = parsePlaceToken(match[2] || "");

      if (!athleteName || !place || isIgnoredAthleteName(athleteName) || !isValidAthleteName(athleteName)) continue;

      const key = `${athleteName}::${place}::`;
      if (seen.has(key)) continue;
      seen.add(key);

      results.push({
        athlete_name: athleteName,
        place,
        weight_class: extractWeightClass(trimmed),
        style: extractStyle(trimmed),
      });
    }
  }

  return results;
}

function extractNamesFromLine(line: string) {
  const cleaned = line
    .replace(/[🥇🥈🥉❗️🏆]+/g, " ")
    .replace(/^[-•*]\s*/, "")
    .trim();

  if (!cleaned || /^(złot|srebrn|brąz|i{1,3}\s+miejsce)/i.test(cleaned)) {
    return [];
  }

  const names: string[] = [];
  const nameRegex = new RegExp(NAME_PATTERN, "gu");

  for (const match of cleaned.matchAll(nameRegex)) {
    const name = normalizeAthleteName(match[1] || "");
    if (name && !isIgnoredAthleteName(name) && isValidAthleteName(name)) {
      names.push(name);
    }
  }

  return names;
}

function isIgnoredAthleteName(name: string) {
  const normalized = name.trim().toLowerCase();

  if (!normalized || normalized.length < 4) {
    return true;
  }

  if (/^(zks|uks|aks|ii|iii|iv|v|vi|vii|viii|ix|x|złoto|srebro|brąz)$/i.test(normalized)) {
    return true;
  }

  if (isNonAthleteName(name)) {
    return true;
  }

  return false;
}

function parsePlaceToken(value: string) {
  const trimmed = value.trim().toLowerCase();

  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }

  return ROMAN_PLACE[trimmed] || 0;
}

function normalizeResultMessage(message: string) {
  return message
    .replace(/\bBrązow/g, "brązow")
    .replace(/\bSrebrn/g, "srebrn")
    .replace(/\bZłot/g, "złot")
    .replace(/\bZłoto\b/g, "złoto")
    .replace(/\bSrebro\b/g, "srebro")
    .replace(/\bBrąz\b/g, "brąz")
    .replace(/[🥇🥈🥉❗️🏆]/g, " ");
}

function stripAcknowledgmentBlocks(message: string) {
  const lines = message.split(/\n+/);
  const kept: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (
      /podziękow|dziękuj|burmistrz|starost|wicestarost|zastępca|zastepca|marszałek|prezydent|urząd|starostwo|samorząd|wsparcie finansowe|wsparcie organizacyjne|gratulacj|oficjal|sponsor|patron|partner|fundac|fundusz|organizator|kurator|osir|mosir|federac|związek|zwiazek|minister|dotac|grant|biuro podróży|hotel|media|marki|wspieraj|wspier/i.test(
        line
      )
    ) {
      continue;
    }

    kept.push(line);
  }

  return kept.join("\n");
}

function normalizeAthleteName(value: string) {
  return normalizeAthleteNameFromFacebook(
    value
      .trim()
      .replace(/\s+/g, " ")
      .replace(/^oraz\s+/i, "")
      .replace(/[🥇🥈🥉❗️🏆]+/g, "")
      .trim()
  );
}

function extractWeightClass(fragment: string) {
  const match = fragment.match(
    /(?:do|kat\.?|kategorii\s+wagowej(?:\s+do)?)\s*(\d+)\s*kg|\b(\d+)\s*kg\b/i
  );
  return match?.[1] || match?.[2] || "";
}

function extractStyle(fragment: string) {
  if (/stylu?\s+klasycznym/i.test(fragment)) return "styl klasyczny";
  if (/stylu?\s+wolnym/i.test(fragment)) return "styl wolny";
  return "";
}

function formatDate(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
