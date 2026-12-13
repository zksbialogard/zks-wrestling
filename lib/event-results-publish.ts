import { buildEventResultsNews } from "./event-results-news";
import type { ResultsNewsAthlete } from "./event-results-news";
import { normalizeNewsImages, type NewsImage } from "./news-images";
import { seedDefaultTemplatesIfEmpty } from "./notifications-db";
import { notifyClubMembers } from "./notify-service";
import { createSupabaseAdmin } from "./supabase";

export async function publishResultsNews(input: {
  title: string;
  eventDate?: string | null;
  location?: string | null;
  athletes: ResultsNewsAthlete[];
  images?: unknown;
  notify?: boolean;
}) {
  const news = buildEventResultsNews(input);
  const images = normalizeNewsImages(input.images);
  const supabase = createSupabaseAdmin();

  const { data: existing } = await supabase
    .from("aktualnosci")
    .select("id")
    .eq("title", news.title)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let newsId = existing?.id as string | undefined;
  let updated = false;

  if (newsId) {
    const { error } = await supabase
      .from("aktualnosci")
      .update({ title: news.title, content: news.content, images })
      .eq("id", newsId);

    if (error) {
      throw new Error(error.message);
    }

    updated = true;
  } else {
    const { data, error } = await supabase
      .from("aktualnosci")
      .insert([{ title: news.title, content: news.content, images }])
      .select("id")
      .single();

    if (error || !data?.id) {
      throw new Error(error?.message || "Nie udało się utworzyć aktualności.");
    }

    newsId = data.id as string;
  }

  let pushSent = 0;

  if (input.notify !== false) {
    await seedDefaultTemplatesIfEmpty();
    const preview =
      news.content.length > 120 ? `${news.content.slice(0, 117).trim()}…` : news.content;
    const notifyResult = await notifyClubMembers({
      templateKey: "news_published",
      variables: { title: news.title, content: preview },
      channels: { inApp: true, push: true },
      type: "news",
    });
    pushSent = notifyResult.pushSent;
  }

  return { newsId, updated, title: news.title, pushSent, images: images as NewsImage[] };
}
