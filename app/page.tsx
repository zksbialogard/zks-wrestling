import Hero from "@/components/hero/Hero";
import News from "@/components/home/News";
import Contact from "@/components/home/Contact";
import Footer from "@/components/home/Footer";
import OrganizationJsonLd from "@/components/seo/OrganizationJsonLd";
import { dateKeyInWarsaw } from "@/lib/date-utils";
import { formatEventDate } from "@/lib/event-utils";
import { getEvents } from "@/lib/events-server";
import { getNews } from "@/lib/news";
import { pickNextPublicEvent } from "@/lib/next-public-event";
import { createPageMetadata } from "@/lib/site-config";

export const metadata = createPageMetadata({
  title: "ZKS Białogard — klub zapaśniczy, zawody i treningi",
  description:
    "ZKS Białogard — zapasy dla dzieci i młodzieży. Aktualności klubu, nadchodzące zawody, zapisy i panel rodzica w oficjalnej aplikacji.",
  path: "/",
});

export const dynamic = "force-dynamic";

async function getAktualnosci() {
  const news = await getNews({ fresh: true });
  return news.slice(0, 3);
}

export default async function Home() {
  const [aktualnosci, events] = await Promise.all([getAktualnosci(), getEvents()]);
  const next = pickNextPublicEvent(events, dateKeyInWarsaw());
  const nextEvent = next
    ? {
        id: String(next.id),
        title: next.title,
        location: next.location,
        dateLabel: formatEventDate(next.event_date),
      }
    : null;

  return (
    <main className="min-h-screen w-full bg-black text-white">
      <OrganizationJsonLd />
      <Hero nextEvent={nextEvent} />

      <News aktualnosci={aktualnosci} />

      <Contact />

      <Footer />
    </main>
  );
}
