"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Bell, Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import EventResultsSection from "@/components/admin/EventResultsSection";
import NotifyEventModal from "@/components/admin/events/NotifyEventModal";
import type { EventItem } from "@/components/admin/events/EventRow";
import RegistrationEditModal from "@/components/admin/RegistrationEditModal";
import { formatEventDate } from "@/lib/event-utils";
import { fetchEventById, type Event } from "@/lib/events";
import { isOnStartList } from "@/lib/registration-types";
import {
  fetchAdminRegistrations,
  updateAdminRegistrationStatus,
  type RegistrationItem,
} from "@/lib/registrations-client";
import { buildStartListMessage, exportStartListToExcel, shareStartListMessage } from "@/lib/start-list-export";
import { latestResultForNames } from "@/lib/latest-result";
import { phoneCallHref } from "@/lib/people-directory";
import type { FacebookEventResults } from "@/lib/facebook-results-types";

export default function AdminEventRegistrationsPage() {
  const params = useParams();
  const eventId = String(params.id);

  const [event, setEvent] = useState<Event | null>(null);
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [editingRegistration, setEditingRegistration] = useState<RegistrationItem | null>(null);
  const [openChildId, setOpenChildId] = useState<string | null>(null);
  const [resultEvents, setResultEvents] = useState<FacebookEventResults[]>([]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [eventData, registrationData] = await Promise.all([
        fetchEventById(eventId),
        fetchAdminRegistrations(eventId),
      ]);

      setEvent(eventData);
      setRegistrations(registrationData);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Błąd ładowania danych.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [eventId]);

  useEffect(() => {
    let cancelled = false;

    async function loadResults() {
      try {
        const response = await fetch("/api/competition-results");
        const payload = (await response.json()) as { results?: FacebookEventResults[] };
        if (!cancelled) {
          setResultEvents(payload.results || []);
        }
      } catch {
        if (!cancelled) {
          setResultEvents([]);
        }
      }
    }

    void loadResults();
    return () => {
      cancelled = true;
    };
  }, []);

  const scratchChild = async (id: string) => {
    if (!confirm("Skreślić dziecko z listy?")) {
      return;
    }

    try {
      await updateAdminRegistrationStatus(id, "rejected");
      toast.success("Dziecko skreślone z listy. Rodzic dostał powiadomienie.");
      loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się skreślić dziecka.");
    }
  };

  const restoreChild = async (id: string) => {
    try {
      await updateAdminRegistrationStatus(id, "approved");
      toast.success("Dziecko wróciło na listę.");
      loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się przywrócić dziecka.");
    }
  };

  const exportToExcel = () => {
    const result = exportStartListToExcel(
      registrations,
      `${event?.title || "zawody"}_lista_startowa`
    );

    if (!result.ok) {
      toast.warning(result.reason);
      return;
    }

    toast.success(`Pobrano listę startową (${result.count} zawodników).`);
  };

  const shareList = async () => {
    const text = buildStartListMessage(event?.title || "Zawody", registrations);
    const result = await shareStartListMessage(text);

    if (!result.ok) {
      if (result.reason) {
        toast.warning(result.reason);
      }
      return;
    }

    toast.success(result.copied ? "Lista skopiowana. Wklej ją w wiadomości." : "Lista gotowa do wysłania.");
  };

  const eventForNotify: EventItem | null = event
    ? {
        id: event.id,
        title: event.title,
        location: event.location,
        event_date: event.event_date,
        registration_deadline: event.registration_deadline,
      }
    : null;

  const onList = registrations.filter((item) => isOnStartList(item.status));
  const scratched = registrations.filter((item) => !isOnStartList(item.status));

  return (
    <>
      <Link
        href="/admin/zawody"
        className="mb-6 inline-flex items-center gap-2 text-sm text-zks-text-muted hover:text-zks-gold-bright"
      >
        <ArrowLeft className="h-4 w-4" />
        Wróć do zawodów
      </Link>

      <AdminPageHeader
        title={event?.title || "Zgłoszenia na zawody"}
        description={
          event
            ? `${event.location} · ${formatEventDate(event.event_date)}`
            : "Lista zgłoszeń na wybrane zawody"
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <button type="button" onClick={loadData} className="zks-btn-outline px-4 py-2 text-xs">
          Odśwież
        </button>
        <button type="button" onClick={exportToExcel} className="zks-btn-primary px-4 py-2 text-xs">
          Lista startowa (Excel)
        </button>
        <button type="button" onClick={() => void shareList()} className="zks-btn-outline px-4 py-2 text-xs">
          Wyślij listę
        </button>
        <button
          type="button"
          onClick={() => setNotifyOpen(true)}
          disabled={!event}
          className="zks-btn-outline inline-flex items-center gap-2 px-4 py-2 text-xs disabled:opacity-60"
          title="Przypomnienie do wszystkich rodziców"
        >
          <Bell className="h-4 w-4" />
          Powiadom rodziców
        </button>
      </div>

      <section className="mb-8">
        <h2 className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
          Lista dzieci
        </h2>
        {onList.length > 0 ? (
          <p className="mt-1 text-sm text-zks-text-muted">
            {onList.length === 1 ? "1 dziecko jedzie." : `${onList.length} dzieci jedzie.`}
          </p>
        ) : null}

        {loading ? (
          <div className="zks-card mt-4 flex items-center gap-3 p-6 text-zks-text-muted">
            <Loader2 className="h-5 w-5 animate-spin" />
            Ładowanie listy...
          </div>
        ) : onList.length === 0 ? (
          <div className="zks-card mt-4 p-6 text-zks-text-muted">Nikt jeszcze nie jest na liście.</div>
        ) : (
          <div className="mt-4 space-y-3">
            {onList.map((registration) => (
              <div key={registration.id} className="zks-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold text-white">
                      {registration.child_name} {registration.child_surname}
                    </h3>
                    <p className="mt-2 text-sm text-zks-text-muted">
                      {registration.child_birth_year}
                    </p>
                    <button
                      type="button"
                      className="mt-2 text-xs font-semibold uppercase tracking-wide text-zks-gold-bright"
                      onClick={() =>
                        setOpenChildId((current) =>
                          current === registration.id ? null : registration.id
                        )
                      }
                    >
                      {openChildId === registration.id ? "Ukryj" : "Szczegóły"}
                    </button>
                    {openChildId === registration.id ? (
                      <StartChildDetails
                        registration={registration}
                        resultEvents={resultEvents}
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingRegistration(registration)}
                      className="zks-btn-outline inline-flex items-center gap-2 px-4 py-2 text-xs"
                    >
                      <Pencil className="h-4 w-4" />
                      Edytuj
                    </button>
                    <button
                      type="button"
                      onClick={() => void scratchChild(registration.id)}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 px-4 py-2 text-xs text-red-300"
                    >
                      Skreśl
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {scratched.length > 0 ? (
          <div className="mt-4 space-y-2">
            {scratched.map((registration) => (
              <div
                key={registration.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zks-gold-mid/15 px-4 py-3 text-sm text-zks-text-muted"
              >
                <span>
                  {registration.child_name} {registration.child_surname} · skreślone
                </span>
                <button
                  type="button"
                  onClick={() => void restoreChild(registration.id)}
                  className="text-xs font-semibold uppercase tracking-wide text-zks-gold-bright"
                >
                  Przywróć
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <EventResultsSection eventId={eventId} registrations={registrations} />

      <NotifyEventModal
        open={notifyOpen}
        event={eventForNotify}
        onClose={() => setNotifyOpen(false)}
      />

      <RegistrationEditModal
        open={Boolean(editingRegistration)}
        registration={editingRegistration}
        onClose={() => setEditingRegistration(null)}
        onSaved={loadData}
      />
    </>
  );
}

function StartChildDetails({
  registration,
  resultEvents,
}: {
  registration: RegistrationItem;
  resultEvents: FacebookEventResults[];
}) {
  const fullName = `${registration.child_name} ${registration.child_surname}`.trim();
  const latest = latestResultForNames(resultEvents, [fullName]);
  const callHref = phoneCallHref(registration.parent_phone || undefined);

  return (
    <dl className="mt-3 flex flex-col gap-2 rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm">
      <div>
        <dt className="text-zks-text-muted">Telefon rodzica</dt>
        <dd>
          {callHref ? (
            <a href={callHref} className="text-zks-gold-bright">
              {registration.parent_phone}
            </a>
          ) : (
            <span className="text-white">Brak telefonu</span>
          )}
        </dd>
      </div>
      <div>
        <dt className="text-zks-text-muted">Waga</dt>
        <dd className="text-white">{registration.child_weight || "—"} kg</dd>
      </div>
      <div>
        <dt className="text-zks-text-muted">Ostatnie miejsce</dt>
        <dd className="text-white">
          {latest ? (
            <Link href={latest.href} className="text-zks-gold-bright">
              {latest.placeLabel} · {latest.eventTitle}
            </Link>
          ) : (
            "Brak opublikowanego miejsca"
          )}
        </dd>
      </div>
    </dl>
  );
}
