export type TrainingExceptionStatus = "cancelled" | "rescheduled";

export function trainingExceptionNeedsMessage(status: TrainingExceptionStatus) {
  return status !== "cancelled";
}

export function trainingExceptionNotice(input: {
  status: TrainingExceptionStatus;
  groupLabel: string;
  dateLabel: string;
  originalStart: string;
  originalEnd: string;
  newStart?: string;
  newEnd?: string;
  message?: string;
}) {
  if (input.status === "cancelled") {
    return `Trening ${input.groupLabel} w dniu ${input.dateLabel} (${input.originalStart}–${input.originalEnd}) został odwołany.`;
  }

  const note = input.message?.trim();
  const base = `Trening ${input.groupLabel} w dniu ${input.dateLabel} został przełożony na godz. ${input.newStart}–${input.newEnd}.`;

  return note ? `${base} ${note}` : base;
}
