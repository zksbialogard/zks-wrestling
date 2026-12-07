"use client";

import { useRef, useState } from "react";
import { FileUp, Loader2, Save, Upload } from "lucide-react";
import { toast } from "sonner";

import {
  previewMembershipParticipantsImport,
  saveMembershipParticipantsImport,
} from "@/lib/membership-fees-client";

type PreviewRow = {
  child_name: string;
  child_surname: string;
  notes?: string;
};

type Props = {
  onSaved: () => void;
};

export default function MembershipImportPanel({ onSaved }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewRows, setPreviewRows] = useState<PreviewRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fileName, setFileName] = useState("");

  const handleFile = async (file: File) => {
    setLoading(true);
    setFileName(file.name);

    try {
      const rows = await previewMembershipParticipantsImport(file);
      setPreviewRows(rows);
      toast.success(`Odczytano ${rows.length} uczestników z pliku.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Import nie powiódł się.");
      setPreviewRows([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    const rows = previewRows
      .map((row) => ({
        child_name: row.child_name.trim(),
        child_surname: row.child_surname.trim(),
        notes: row.notes,
      }))
      .filter((row) => row.child_name && row.child_surname);

    if (!rows.length) {
      toast.error("Dodaj co najmniej jednego uczestnika z imieniem i nazwiskiem.");
      return;
    }

    setSaving(true);

    try {
      const result = await saveMembershipParticipantsImport(rows);
      toast.success(
        `Zapisano listę: ${result.added} nowych, ${result.updated} zaktualizowanych (${result.linkedToApp} z aplikacją, ${result.withoutApp} bez aplikacji).`
      );
      setPreviewRows([]);
      setFileName("");
      onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Nie udało się zapisać listy.");
    } finally {
      setSaving(false);
    }
  };

  const updateRow = (index: number, field: "child_name" | "child_surname", value: string) => {
    setPreviewRows((rows) =>
      rows.map((row, rowIndex) => (rowIndex === index ? { ...row, [field]: value } : row))
    );
  };

  const removeRow = (index: number) => {
    setPreviewRows((rows) => rows.filter((_, rowIndex) => rowIndex !== index));
  };

  const addEmptyRow = () => {
    setPreviewRows((rows) => [...rows, { child_name: "", child_surname: "" }]);
  };

  return (
    <div className="zks-card zks-card-pad">
      <h3 className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
        Utwórz listę z pliku Word / Excel
      </h3>
      <p className="mt-2 text-sm text-zks-text-muted">
        Wgraj plik .docx, .xlsx lub .txt z listą uczestników (format: Imię Nazwisko w każdej linii).
        Możesz też dodać wiersze ręcznie i edytować listę przed zapisaniem — duplikaty imienia i
        nazwiska nie zostaną zapisane ponownie.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".docx,.xlsx,.xls,.txt,.csv"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              void handleFile(file);
            }
            event.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={loading}
          onClick={() => fileInputRef.current?.click()}
          className="zks-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          Wybierz plik
        </button>
        <button
          type="button"
          onClick={addEmptyRow}
          className="zks-btn-outline inline-flex items-center gap-2 px-4 py-2.5 text-xs"
        >
          Dodaj wiersz
        </button>
        {previewRows.length > 0 ? (
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="zks-btn-outline inline-flex items-center gap-2 px-4 py-2.5 text-xs disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Zapisz listę ({previewRows.length})
          </button>
        ) : null}
      </div>

      {fileName ? (
        <p className="mt-3 inline-flex items-center gap-2 text-xs text-zks-text-muted">
          <FileUp className="h-3.5 w-3.5" />
          {fileName}
        </p>
      ) : null}

      {previewRows.length > 0 ? (
        <div className="mt-5 overflow-x-auto rounded-xl border border-zks-gold-mid/20">
          <table className="min-w-full text-sm">
            <thead className="bg-zks-black/40 text-left text-xs uppercase tracking-wide text-zks-gold-mid">
              <tr>
                <th className="px-3 py-2">Lp.</th>
                <th className="px-3 py-2">Imię</th>
                <th className="px-3 py-2">Nazwisko</th>
                <th className="px-3 py-2 text-right">Akcja</th>
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row, index) => (
                <tr key={`${row.child_name}-${row.child_surname}-${index}`} className="border-t border-zks-gold-mid/10">
                  <td className="px-3 py-2 text-zks-text-muted">{index + 1}</td>
                  <td className="px-3 py-2">
                    <input
                      value={row.child_name}
                      onChange={(event) => updateRow(index, "child_name", event.target.value)}
                      className="w-full min-w-[120px] rounded border border-zks-gold-mid/20 bg-zks-black px-2 py-1.5 text-white"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      value={row.child_surname}
                      onChange={(event) => updateRow(index, "child_surname", event.target.value)}
                      className="w-full min-w-[140px] rounded border border-zks-gold-mid/20 bg-zks-black px-2 py-1.5 text-white"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeRow(index)}
                      className="text-xs text-red-300 hover:text-red-200"
                    >
                      Usuń
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
