import { collection, getDocs, orderBy, query } from "firebase/firestore";

import { db } from "./firebase";
import type { VideoItem, VideoSource } from "./video-types";

function mapVideo(id: string, data: Record<string, unknown>): VideoItem | null {
  const title = typeof data.title === "string" ? data.title.trim() : "";
  const url = typeof data.url === "string" ? data.url.trim() : "";
  const posterUrl = typeof data.posterUrl === "string" ? data.posterUrl.trim() : "";
  const source = data.source === "youtube" || data.source === "upload" ? data.source : null;

  if (!title || !url || !posterUrl || !source) {
    return null;
  }

  const createdAt = (data.createdAt as { seconds?: number } | undefined)?.seconds
    ? new Date((data.createdAt as { seconds: number }).seconds * 1000).toISOString()
    : undefined;

  return {
    id,
    title,
    source: source as VideoSource,
    url,
    posterUrl,
    youtubeId: typeof data.youtubeId === "string" ? data.youtubeId : undefined,
    createdAt,
  };
}

export async function fetchClubVideos(): Promise<VideoItem[]> {
  try {
    const snapshot = await getDocs(
      query(collection(db, "videos"), orderBy("createdAt", "desc"))
    );

    return snapshot.docs
      .map((item) => mapVideo(item.id, item.data() as Record<string, unknown>))
      .filter((item): item is VideoItem => Boolean(item))
      .slice(0, 6);
  } catch (error) {
    console.error("fetchClubVideos:", error);
    return [];
  }
}
