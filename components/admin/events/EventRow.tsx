"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Bell,
  CalendarDays,
  FileSpreadsheet,
  MapPin,
  Send,
  Pencil,
  Trash2,
} from "lucide-react";

import { deleteEvent } from "@/lib/events";
import { fetchAdminRegistrations } from "@/lib/registrations-client";
import { buildStartListMessage, exportStartListToExcel, shareStartListMessage } from "@/lib/start-list-export";
import { getEventRegistrationStatus } from "@/lib/event-utils";
import AddToCalendarButton from "@/components/calendar/AddToCalendarButton";
import EventStatusBadge from "./EventStatusBadge";

export type EventItem = {
  id: string;
  title: string;
  location: string;
  event_date: string;
  registration_deadline: string;
  event_type?: string;
  registrations_enabled?: boolean | null;
};

interface Props {
  event: EventItem;
  entries?: number;
  onEdit: (event: EventItem) => void;
  onNotify: (event: EventItem) => void;
  onDeleted: (id: string) => void;
  moderatorMode?: boolean;
}

export default function EventRow({
  event,
  entries = 0,
  onEdit,
  onNotify,
  onDeleted,
  moderatorMode = false,
}: Props) {
  const router = useRouter();
  const registrationStatus = getEventRegistrationStatus(event);

  const remove = async () => {
    if (!confirm(`Usunąć zawody „${event.title}"?`)) return;

    try {
      await deleteEvent(event.id);
      onDeleted(event.id);
      toast.success("Zawody zostały usunięte.");
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Nie udało się usunąć zawodów.";
      toast.error(message);
    }
  };

  const notify = () => {
    onNotify(event);
  };

  const downloadStartList = async () => {
    try {
      const registrations = await fetchAdminRegistrations(event.id);
      const result = exportStartListToExcel(
        registrations,
        `${event.title}_lista_startowa`
      );

      if (!result.ok) {
        toast.warning(result.reason);
        return;
      }

      toast.success(`Lista startowa pobrana (${result.count} zawodników).`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Nie udało się pobrać listy startowej."
      );
    }
  };

  const shareStartList = async () => {
    try {
      const registrations = await fetchAdminRegistrations(event.id);
      const text = buildStartListMessage(event.title, registrations);
      const result = await shareStartListMessage(text);

      if (!result.ok) {
        if (result.reason) {
          toast.warning(result.reason);
        }
        return;
      }

      toast.success(result.copied ? "Lista skopiowana. Wklej ją w wiadomości." : "Lista gotowa do wysłania.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się wysłać listy.");
    }
  };

  return (
    <div className="zks-card p-5 transition hover:border-zks-gold-mid/40 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-white sm:text-2xl">{event.title}</h2>
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-zks-text-muted">
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-zks-gold-mid" />
              {event.location}
            </span>
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-zks-gold-mid" />
              {new Date(event.event_date).toLocaleDateString("pl-PL")}
            </span>
          </div>
        </div>

        <EventStatusBadge status={registrationStatus} />
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {!moderatorMode ? (
          <div className="text-sm font-semibold text-zks-gold-bright">
            Zgłoszeń: {entries}
          </div>
        ) : (
          <div />
        )}

        <div className="flex flex-wrap gap-2">
          {!moderatorMode ? (
            <>
              <Link
                href={`/admin/zawody/${event.id}`}
                className="zks-btn-primary px-4 py-2 text-xs"
              >
                Zgłoszenia
              </Link>

              <button
                type="button"
                onClick={downloadStartList}
                className="zks-btn-outline inline-flex items-center gap-2 px-4 py-2 text-xs"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Excel
              </button>
              <button
                type="button"
                onClick={shareStartList}
                className="zks-btn-outline inline-flex items-center gap-2 px-4 py-2 text-xs"
              >
                <Send className="h-4 w-4" />
                Wyślij listę
              </button>
            </>
          ) : null}

          <button
            type="button"
            onClick={() => onEdit(event)}
            className="zks-btn-outline inline-flex items-center gap-2 px-4 py-2 text-xs"
          >
            <Pencil className="h-4 w-4" />
            Edytuj
          </button>

          <AddToCalendarButton
            title={event.title}
            date={event.event_date}
            location={event.location}
            filename={event.title}
          />

          <button
            type="button"
            onClick={notify}
            className="rounded-lg border border-zks-gold-mid/30 p-2.5 text-zks-gold-bright transition hover:border-zks-gold-mid"
            aria-label="Powiadom"
          >
            <Bell className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={remove}
            className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 px-4 py-2 text-xs text-red-400 transition hover:bg-red-500/10"
          >
            <Trash2 className="h-4 w-4" />
            Usuń
          </button>
        </div>
      </div>
    </div>
  );
}
