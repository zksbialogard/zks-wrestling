"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Download,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import { toast } from "sonner";

import MembershipImportPanel from "@/components/admin/membership/MembershipImportPanel";
import {
  addAdminMembershipParticipant,
  deleteAdminMembershipParticipant,
  fetchAdminMembershipParticipants,
  previewAdminMembershipParticipantsFromApp,
  syncAdminMembershipParticipantsFromApp,
  updateAdminMembershipParticipant,
  type MembershipParticipantItem,
} from "@/lib/membership-fees-client";

type Props = {
  refreshKey?: number;
  onChanged?: () => void;
};

export default function MembershipParticipantsPanel({ refreshKey = 0, onChanged }: Props) {
  const [participants, setParticipants] = useState<MembershipParticipantItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [appPreview, setAppPreview] = useState({
    totalInApp: 0,
    alreadyOnList: 0,
    newToAdd: 0,
  });
  const [search, setSearch] = useState("");
  const [newName, setNewName] = useState("");
  const [newSurname, setNewSurname] = useState("");
  const [adding, setAdding] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminMembershipParticipants(false);
      setParticipants(data.participants);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się wczytać listy.");
    } finally {
      setLoading(false);
    }
  };

  const loadAppPreview = async () => {
    setPreviewLoading(true);
    try {
      const preview = await previewAdminMembershipParticipantsFromApp();
      setAppPreview({
        totalInApp: preview.totalInApp,
        alreadyOnList: preview.alreadyOnList,
        newToAdd: preview.newToAdd,
      });
    } catch (error) {
      console.error(error);
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    void load();
    void loadAppPreview();
  }, [refreshKey]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return participants;

    return participants.filter((item) =>
      `${item.child_name} ${item.child_surname}`.toLowerCase().includes(query)
    );
  }, [participants, search]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = await syncAdminMembershipParticipantsFromApp();

      if (result.added === 0 && result.updated === 0) {
        toast.info("Brak nowych zawodników do pobrania z aplikacji.");
      } else {
        toast.success(
          `Pobrano z aplikacji: ${result.added} nowych, ${result.updated} zaktualizowanych (bez duplikatów).`
        );
      }

      await load();
      await loadAppPreview();
      onChanged?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Pobieranie nie powiodło się.");
    } finally {
      setSyncing(false);
    }
  };

  const handleAdd = async () => {
    if (!newName.trim() || !newSurname.trim()) {
      toast.error("Podaj imię i nazwisko.");
      return;
    }

    setAdding(true);
    try {
      const result = await addAdminMembershipParticipant({
        child_name: newName.trim(),
        child_surname: newSurname.trim(),
      });

      if (result.created) {
        toast.success(
          result.linkedToApp
            ? "Dodano uczestnika i powiązano z kontem w aplikacji."
            : "Dodano uczestnika do listy."
        );
      } else {
        toast.info(
          result.linkedToApp
            ? "Uczestnik już był na liście — zaktualizowano powiązanie z aplikacją."
            : "Uczestnik już był na liście — dane zostały uaktualnione."
        );
      }

      setNewName("");
      setNewSurname("");
      await load();
      await loadAppPreview();
      onChanged?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się dodać.");
    } finally {
      setAdding(false);
    }
  };

  const toggleActive = async (participant: MembershipParticipantItem) => {
    try {
      await updateAdminMembershipParticipant({
        id: participant.id,
        active: !participant.active,
      });
      await load();
      onChanged?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się zapisać.");
    }
  };

  const handleDelete = async (id: string) => {
    if (
      !window.confirm(
        "Zabrać tę osobę z listy składek? Konto w aplikacji zostaje, a kolejne generowanie jej nie dopisze."
      )
    ) {
      return;
    }

    try {
      await deleteAdminMembershipParticipant(id);
      toast.success("Osoba zdjęta z listy składek.");
      await load();
      await loadAppPreview();
      onChanged?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się usunąć.");
    }
  };

  const activeCount = participants.filter((item) => item.active).length;
  const withAppCount = participants.filter((item) => item.active && item.parent_uid).length;

  return (
    <div className="space-y-6">
      <div className="zks-card zks-card-pad">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h3 className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
              Pobierz uczestników z aplikacji
            </h3>
            <p className="mt-2 text-sm text-zks-text-muted">
              Pobiera zawodników dodanych przez rodziców w aplikacji. System nie tworzy
              duplikatów — dopasowuje po imieniu, nazwisku i ID dziecka.
            </p>
            <p className="mt-2 text-sm text-zks-text">
              {previewLoading ? (
                "Sprawdzanie listy w aplikacji..."
              ) : (
                <>
                  W aplikacji: <strong>{appPreview.totalInApp}</strong> · na liście:{" "}
                  <strong>{appPreview.alreadyOnList}</strong> · do dodania:{" "}
                  <strong>{appPreview.newToAdd}</strong>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            disabled={syncing || previewLoading}
            onClick={handleSync}
            className="zks-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs disabled:opacity-60"
          >
            {syncing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Pobierz z aplikacji
          </button>
        </div>
      </div>

      <div className="zks-card zks-card-pad">
        <h3 className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
          Dodaj ręcznie
        </h3>
        <p className="mt-2 text-sm text-zks-text-muted">
          Wpisz imię i nazwisko osoby, która nie korzysta z aplikacji. Zostanie zapisana na liście składek.
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="Imię"
            className="rounded-lg border border-zks-gold-mid/30 bg-zks-black px-4 py-2.5 text-white outline-none"
          />
          <input
            value={newSurname}
            onChange={(event) => setNewSurname(event.target.value)}
            placeholder="Nazwisko"
            className="rounded-lg border border-zks-gold-mid/30 bg-zks-black px-4 py-2.5 text-white outline-none"
          />
          <button
            type="button"
            disabled={adding}
            onClick={handleAdd}
            className="zks-btn-outline inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs disabled:opacity-60"
          >
            {adding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            Dodaj do listy
          </button>
        </div>
      </div>

      <MembershipImportPanel
        onSaved={() => {
          void load();
          void loadAppPreview();
          onChanged?.();
        }}
      />

      <div className="zks-card zks-card-pad">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h3 className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
              Twoja lista uczestników
            </h3>
            <p className="mt-2 text-sm text-zks-text-muted">
              Aktywni: {activeCount} · z aplikacją: {withAppCount} · bez aplikacji:{" "}
              {activeCount - withAppCount}
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              void load();
              void loadAppPreview();
            }}
            className="zks-btn-outline inline-flex items-center gap-2 px-4 py-2.5 text-xs disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Odśwież listę
          </button>
        </div>

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Szukaj uczestnika..."
          className="mt-4 w-full rounded-lg border border-zks-gold-mid/30 bg-zks-black px-4 py-2.5 text-white outline-none"
        />

        {loading ? (
          <div className="mt-6 flex items-center gap-3 text-zks-text-muted">
            <Loader2 className="h-5 w-5 animate-spin" />
            Ładowanie listy...
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-zks-gold-mid/20 p-8 text-center text-sm text-zks-text-muted">
            Lista jest pusta. Pobierz uczestników z aplikacji, dodaj ręcznie lub zaimportuj plik
            Word/Excel.
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-xl border border-zks-gold-mid/20">
            <table className="min-w-full text-sm">
              <thead className="bg-zks-black/40 text-left text-xs uppercase tracking-wide text-zks-gold-mid">
                <tr>
                  <th className="px-4 py-3">Uczestnik</th>
                  <th className="px-4 py-3">Źródło</th>
                  <th className="px-4 py-3">Aplikacja</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Akcja</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((participant) => (
                  <tr key={participant.id} className="border-t border-zks-gold-mid/10">
                    <td className="px-4 py-3 font-medium text-white">
                      {participant.child_name} {participant.child_surname}
                    </td>
                    <td className="px-4 py-3 capitalize text-zks-text-muted">
                      {participant.source === "app"
                        ? "Aplikacja"
                        : participant.source === "import"
                          ? "Import"
                          : "Ręcznie"}
                    </td>
                    <td className="px-4 py-3">
                      {participant.parent_uid ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <UserCheck className="h-4 w-4" />
                          Tak
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-zks-text-muted">
                          <UserX className="h-4 w-4" />
                          Brak
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {participant.active ? (
                        <span className="text-emerald-300">Aktywny</span>
                      ) : (
                        <span className="text-zks-text-muted">Nieaktywny</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => toggleActive(participant)}
                          className="zks-btn-outline px-3 py-1.5 text-[11px]"
                        >
                          {participant.active ? "Wyłącz" : "Włącz"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(participant.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] text-red-300 hover:text-red-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Usuń z listy
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
