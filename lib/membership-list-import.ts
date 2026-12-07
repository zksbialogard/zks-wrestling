export type ParsedParticipantRow = {
  child_name: string;
  child_surname: string;
  notes?: string;
};

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function stripListPrefix(line: string) {
  return line
    .replace(/^[\s\-•*]+/, "")
    .replace(/^\d+[\.)]\s*/, "")
    .trim();
}

function splitNameParts(line: string) {
  const cleaned = stripListPrefix(normalizeWhitespace(line));

  if (!cleaned) {
    return null;
  }

  if (cleaned.includes("\t")) {
    const [first, second] = cleaned.split("\t").map((part) => normalizeWhitespace(part));
    if (first && second) {
      return { child_name: first, child_surname: second };
    }
  }

  if (cleaned.includes(";")) {
    const [first, second] = cleaned.split(";").map((part) => normalizeWhitespace(part));
    if (first && second) {
      return { child_name: first, child_surname: second };
    }
  }

  const commaParts = cleaned.split(",").map((part) => normalizeWhitespace(part));
  if (commaParts.length >= 2 && commaParts[0] && commaParts[1]) {
    return { child_name: commaParts[0], child_surname: commaParts[1] };
  }

  const spaceParts = cleaned.split(" ").filter(Boolean);
  if (spaceParts.length >= 2) {
    return {
      child_name: spaceParts[0],
      child_surname: spaceParts.slice(1).join(" "),
    };
  }

  return null;
}

export function parseParticipantText(text: string): ParsedParticipantRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const rows: ParsedParticipantRow[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (
      lower.startsWith("lp") ||
      lower.startsWith("imi") ||
      lower.startsWith("nazw") ||
      lower.startsWith("zawodnik") ||
      lower.startsWith("uczestnik") ||
      lower === "składki" ||
      lower === "skladki"
    ) {
      continue;
    }

    const parsed = splitNameParts(line);
    if (!parsed) {
      continue;
    }

    const key = `${parsed.child_name.toLowerCase()}|${parsed.child_surname.toLowerCase()}`;
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    rows.push(parsed);
  }

  return rows;
}

export async function extractTextFromDocxBuffer(buffer: Buffer) {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value || "";
}

export async function parseParticipantDocxBuffer(buffer: Buffer) {
  const text = await extractTextFromDocxBuffer(buffer);
  return parseParticipantText(text);
}

export async function parseParticipantXlsxBuffer(buffer: Buffer) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];

  if (!sheet) {
    return [] as ParsedParticipantRow[];
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { defval: "" });
  const parsed: ParsedParticipantRow[] = [];
  const seen = new Set<string>();

  for (const row of rows) {
    const values = Object.values(row).map((value) => normalizeWhitespace(String(value)));
    const imie =
      row.imie ||
      row.Imię ||
      row.IMIE ||
      row["Imię"] ||
      values[0] ||
      "";
    const nazwisko =
      row.nazwisko ||
      row.Nazwisko ||
      row.NAZWISKO ||
      values[1] ||
      "";

    if (!imie || !nazwisko) {
      const fromLine = splitNameParts(values.filter(Boolean).join(" "));
      if (fromLine) {
        const key = `${fromLine.child_name.toLowerCase()}|${fromLine.child_surname.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          parsed.push(fromLine);
        }
      }
      continue;
    }

    const key = `${imie.toLowerCase()}|${nazwisko.toLowerCase()}`;
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    parsed.push({
      child_name: normalizeWhitespace(String(imie)),
      child_surname: normalizeWhitespace(String(nazwisko)),
    });
  }

  return parsed;
}

export async function parseParticipantUpload(
  fileName: string,
  buffer: Buffer
): Promise<ParsedParticipantRow[]> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".docx")) {
    return parseParticipantDocxBuffer(buffer);
  }

  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    return parseParticipantXlsxBuffer(buffer);
  }

  if (lower.endsWith(".txt") || lower.endsWith(".csv")) {
    return parseParticipantText(buffer.toString("utf8"));
  }

  throw new Error("Obsługiwane formaty: .docx, .xlsx, .txt, .csv");
}
