"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";

import Link from "next/link";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import NewsImagesPicker from "@/components/admin/NewsImagesPicker";
import AuthField from "@/components/auth/AuthField";
import { useAuth } from "@/components/auth/AuthProvider";
import { clubPostResultMessage } from "@/lib/club-post";
import {
  createNews,
  deleteNews,
  getNews,
  updateNews,
  type NewsItem,
  type NewsImage,
} from "@/lib/news";
import { saveVideoToFirestore } from "@/lib/video-admin";
import { parseYoutubeVideoId, youtubePosterUrl } from "@/lib/video-utils";
import { isAdminRole } from "@/lib/user-roles";

export default function AdminAktualnosciPage() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [notifyParents, setNotifyParents] = useState(true);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [images, setImages] = useState<NewsImage[]>([]);
  const { profile } = useAuth();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const loadNews = async (options?: { showLoading?: boolean; fresh?: boolean }) => {
    const showLoading = options?.showLoading ?? false;

    if (showLoading) {
      setLoading(true);
    }

    const data = await getNews({
      fresh: options?.fresh ?? showLoading,
      includeFirebase: true,
    });
    setNews(data);

    if (showLoading) {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNews({ showLoading: true, fresh: true });
  }, []);

  const resetForm = () => {
    setTitle("");
    setContent("");
    setNotifyParents(true);
    setYoutubeUrl("");
    setImages([]);
    setEditingId(null);
  };

  const saveNews = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!title || !content) {
      toast.error("Uzupełnij tytuł i treść.");
      return;
    }

    const trimmedVideo = youtubeUrl.trim();
    const youtubeId = !editingId && trimmedVideo ? parseYoutubeVideoId(trimmedVideo) : null;

    if (!editingId && trimmedVideo && !youtubeId) {
      toast.error("Podaj poprawny link YouTube albo zostaw to pole puste.");
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await updateNews(editingId, { title, content, images });
        setNews((prev) =>
          prev.map((item) =>
            item.id === editingId ? { ...item, title, content, images } : item
          )
        );
        toast.success("Aktualność zaktualizowana.");
      } else {
        await createNews({ title, content, notify: notifyParents, images });

        if (youtubeId) {
          await saveVideoToFirestore({
            title: title.trim(),
            source: "youtube",
            youtubeId,
            url: `https://www.youtube.com/watch?v=${youtubeId}`,
            posterUrl: youtubePosterUrl(youtubeId),
          });
        }

        toast.success(clubPostResultMessage({ notify: notifyParents, video: Boolean(youtubeId) }));
      }

      resetForm();
      await loadNews({ fresh: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Nie udało się zapisać aktualności.";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item: NewsItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setImages(item.images || []);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const removeNews = async (id: string) => {
    if (!confirm("Usunąć tę aktualność?")) return;

    try {
      await deleteNews(id);
      setNews((prev) => prev.filter((item) => item.id !== id));
      toast.success("Aktualność usunięta.");
      if (editingId === id) resetForm();
      await loadNews({ fresh: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Nie udało się usunąć aktualności.";
      toast.error(message);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Wiadomość do klubu"
        description="Jeden wpis: tekst, zdjęcia i opcjonalnie film. Powiadomienie jest dzwonkiem przy tej wiadomości."
      />

      <form ref={formRef} onSubmit={saveNews} className="zks-card mb-8 space-y-4 p-6">
        <h2 className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
          {editingId ? "Edytuj wiadomość" : "Nowa wiadomość"}
        </h2>

        <AuthField
          label="Tytuł"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Np. Obóz letni 2026"
        />

        <label className="block space-y-2">
          <span className="text-xs font-medium uppercase tracking-[0.15em] text-zks-gold-mid">
            Treść
          </span>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={6}
            placeholder="Treść aktualności..."
            className="w-full rounded-lg border border-zks-gold-mid/30 bg-zks-black px-4 py-3 text-sm text-white outline-none focus:border-zks-gold-mid"
          />
        </label>

        <NewsImagesPicker
          value={images}
          onChange={setImages}
          disabled={saving}
          cleanupStorageOnRemove={!editingId}
        />

        {!editingId && (
          <AuthField
            label="Film z YouTube (opcjonalnie)"
            value={youtubeUrl}
            onChange={(event) => setYoutubeUrl(event.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
          />
        )}

        {!editingId && (
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-zks-gold-mid/20 bg-zks-black/40 p-4">
            <input
              type="checkbox"
              checked={notifyParents}
              onChange={(e) => setNotifyParents(e.target.checked)}
              className="mt-1 h-4 w-4 accent-zks-gold"
            />
            <span className="text-sm text-zks-text">
              <span className="font-semibold text-white">
                Powiadom rodziców (aplikacja + push)
              </span>
              <span className="mt-1 block text-xs text-zks-text-muted">
                Wysyła powiadomienie o nowej aktualności do wszystkich rodziców w panelu.
              </span>
            </span>
          </label>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="zks-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {editingId ? "Zapisz zmiany" : "Opublikuj"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="zks-btn-outline px-6 py-2.5 text-sm"
            >
              Anuluj edycję
            </button>
          )}
        </div>
      </form>

      <h2 className="mb-4 font-[family-name:var(--font-heading)] text-xl font-bold uppercase text-white">
        Opublikowane ({news.length})
      </h2>

      {loading ? (
        <p className="text-zks-text-muted">Ładowanie...</p>
      ) : news.length === 0 ? (
        <div className="zks-card p-6 text-zks-text-muted">Brak aktualności.</div>
      ) : (
        <div className="space-y-4">
          {news.map((item) => (
            <article key={item.id} className="zks-card p-6">
              <h3 className="text-xl font-bold text-zks-gold-bright">{item.title}</h3>
              {item.created_at && (
                <p className="mt-1 text-xs text-zks-text-muted">
                  {new Date(item.created_at).toLocaleDateString("pl-PL")}
                </p>
              )}
              <p className="mt-4 whitespace-pre-wrap text-sm text-zks-text">{item.content}</p>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-zks-gold-mid/15 pt-4">
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="zks-btn-outline inline-flex items-center gap-2 px-4 py-2 text-xs"
                >
                  Edytuj
                </button>
                <button
                  type="button"
                  onClick={() => removeNews(item.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 px-4 py-2 text-xs text-red-400 transition hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                  Usuń
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/admin/galeria" className="zks-btn-outline inline-flex min-h-[44px] items-center px-4 py-2 text-sm">
          Osobne zdjęcia
        </Link>
        <Link href="/admin/wideo" className="zks-btn-outline inline-flex min-h-[44px] items-center px-4 py-2 text-sm">
          Archiwum filmów
        </Link>
        {isAdminRole(profile?.rola) ? (
          <Link href="/admin/szablony" className="zks-btn-outline inline-flex min-h-[44px] items-center px-4 py-2 text-sm">
            Szablony automatyczne
          </Link>
        ) : null}
      </div>
    </>
  );
}
