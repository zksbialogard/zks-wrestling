"use client";

import { CalendarPlus } from "lucide-react";

import { buildCalendarIcs, downloadCalendarIcs } from "@/lib/calendar-ics";

type AddToCalendarButtonProps = {
  title: string;
  date: string;
  endDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  location?: string;
  description?: string;
  filename: string;
  className?: string;
};

export default function AddToCalendarButton({
  title,
  date,
  endDate,
  startTime,
  endTime,
  location,
  description,
  filename,
  className = "zks-btn-outline inline-flex items-center gap-2 px-4 py-2 text-xs",
}: AddToCalendarButtonProps) {
  return (
    <button
      type="button"
      className={className}
      onClick={() =>
        downloadCalendarIcs(
          filename,
          buildCalendarIcs({
            title,
            date,
            endDate,
            startTime,
            endTime,
            location,
            description,
          })
        )
      }
    >
      <CalendarPlus className="h-4 w-4" strokeWidth={2.25} />
      Kalendarz
    </button>
  );
}
