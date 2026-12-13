export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import CompetitionResultDetail from "@/components/events/CompetitionResultDetail";
import { findFacebookEventBySlug, facebookEventPath } from "@/lib/facebook-event-slug";
import { formatEventDate } from "@/lib/event-utils";
import { FACEBOOK_RESULTS_YEAR, listPublicFacebookResults } from "@/lib/facebook-results-sync";
import { createPageMetadata } from "@/lib/site-config";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = findFacebookEventBySlug(
    await listPublicFacebookResults(FACEBOOK_RESULTS_YEAR),
    slug
  );

  if (!event) {
    return createPageMetadata({
      title: "Wyniki zawodów",
      description: "Wyniki zawodów ZKS Białogard.",
      path: "/zawody/wyniki-zawodow",
    });
  }

  const dateLabel = event.event_date ? formatEventDate(event.event_date) : "sezon 2026";

  return createPageMetadata({
    title: event.event_title,
    description: `${event.event_title} · ${dateLabel}. Miejsca zawodników ZKS Białogard.`,
    path: facebookEventPath(event.event_title, event.event_date),
  });
}

export default async function WynikZawodowPage({ params }: Props) {
  const { slug } = await params;
  const event = findFacebookEventBySlug(
    await listPublicFacebookResults(FACEBOOK_RESULTS_YEAR),
    slug
  );

  if (!event) {
    notFound();
  }

  return (
    <main className="app-page relative overflow-hidden">
      <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-zks-gold/10 blur-[120px]" />
      <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-zks-gold-deep/10 blur-[140px]" />

      <section className="relative mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <CompetitionResultDetail event={event} />
      </section>
    </main>
  );
}
