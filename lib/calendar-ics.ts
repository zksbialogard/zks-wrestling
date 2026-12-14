type CalendarEventInput = {
  title: string;
  date: string;
  endDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  location?: string;
  description?: string;
};

function compactDate(dateKey: string) {
  return dateKey.slice(0, 10).replace(/-/g, "");
}

function compactTime(value: string) {
  const [hour, minute] = value.split(":");
  return `${hour.padStart(2, "0")}${minute.padStart(2, "0")}00`;
}

export function nextDateKey(dateKey: string) {
  const [year, month, day] = dateKey.slice(0, 10).split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + 1);
  const nextMonth = String(date.getMonth() + 1).padStart(2, "0");
  const nextDay = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${nextMonth}-${nextDay}`;
}

function icsEscape(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

export function buildCalendarIcs(input: CalendarEventInput) {
  const start = input.date.slice(0, 10);
  const end = input.endDate && input.endDate.slice(0, 10) >= start ? input.endDate.slice(0, 10) : start;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ZKS Bialogard//Manager//PL",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${compactDate(start)}-${icsEscape(input.title)}@zksbialogard.pl`,
    `SUMMARY:${icsEscape(input.title)}`,
  ];

  if (input.startTime) {
    lines.push(`DTSTART:${compactDate(start)}T${compactTime(input.startTime)}`);
    lines.push(
      `DTEND:${compactDate(end)}T${compactTime(input.endTime || input.startTime)}`
    );
  } else {
    lines.push(`DTSTART;VALUE=DATE:${compactDate(start)}`);
    lines.push(`DTEND;VALUE=DATE:${compactDate(nextDateKey(end))}`);
  }

  if (input.location?.trim()) {
    lines.push(`LOCATION:${icsEscape(input.location.trim())}`);
  }

  if (input.description?.trim()) {
    lines.push(`DESCRIPTION:${icsEscape(input.description.trim())}`);
  }

  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadCalendarIcs(filename: string, contents: string) {
  const blob = new Blob([contents], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".ics") ? filename : `${filename}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
