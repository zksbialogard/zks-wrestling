"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PanelLoadingState, PanelPage, PanelPageHeader } from "@/components/layout/PanelLayout";
import NewsImagesGallery from "@/components/news/NewsImagesGallery";
import UnreadClubAlerts from "@/components/notifications/UnreadClubAlerts";
import { getNews, type NewsItem } from "@/lib/news";
import { fetchClubVideos } from "@/lib/video-client";
import type { VideoItem } from "@/lib/video-types";

type ClubFeedProps = {
  galleryHref: string;
};

export default function ClubFeed({ galleryHref }: ClubFeedProps) {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [items, clips] = await Promise.all([
          getNews({ includeFirebase: true }),
          fetchClubVideos(),
        ]);

        if (!cancelled) {
          setNews(items);
          setVideos(clips);
        }
      } catch {
        if (!cancelled) {
          setNews([]);
          setVideos([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <PanelPage>
      <PanelPageHeader
        title="Klub"
        description="Komunikaty, zdjęcia i filmy. Nowe alerty są na górze tej listy."
      />

      <UnreadClubAlerts />

      {loading ? (
        <PanelLoadingState label="Ładowanie wiadomości..." />
      ) : news.length === 0 && videos.length === 0 ? (
        <div className="zks-card zks-card-pad text-sm text-zks-text-muted">
          Brak komunikatów od klubu.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {news.map((item) => (
            <article key={item.id} className="zks-card zks-card-pad">
              <h2 className="font-[family-name:var(--font-heading)] text-xl font-bold text-white">
                {item.title}
              </h2>
              {item.created_at ? (
                <p className="mt-1 text-xs uppercase tracking-wide text-zks-text-muted">
                  {new Date(item.created_at).toLocaleDateString("pl-PL", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              ) : null}
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zks-text">
                {item.content}
              </p>
              <NewsImagesGallery images={item.images || []} title={item.title} />
            </article>
          ))}

          {videos.map((video) => (
            <a
              key={video.id}
              href={video.url}
              target="_blank"
              rel="noreferrer"
              className="zks-card zks-card-pad block transition hover:border-zks-gold-mid/50"
            >
              <p className="text-xs font-medium uppercase tracking-wide text-zks-gold-mid">Film</p>
              <p className="mt-1 font-[family-name:var(--font-heading)] text-lg font-bold text-white">
                {video.title}
              </p>
            </a>
          ))}
        </div>
      )}

      <Link href={galleryHref} className="text-sm text-zks-gold-bright underline">
        Wszystkie zdjęcia
      </Link>
    </PanelPage>
  );
}
