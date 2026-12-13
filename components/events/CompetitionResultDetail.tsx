import Link from "next/link";
import { ArrowLeft, Trophy } from "lucide-react";

import type { FacebookEventResults } from "@/lib/facebook-results-types";
import { groupResultsByPlace, resultCountLabel } from "@/lib/facebook-event-slug";
import { formatEventDate } from "@/lib/event-utils";
import { clubPlaceLabel, placeLabel } from "@/lib/place-utils";

type Props = {
  event: FacebookEventResults;
};

export default function CompetitionResultDetail({ event }: Props) {
  const groups = groupResultsByPlace(event.results);

  return (
    <article className="mx-auto w-full max-w-3xl">
      <Link
        href="/zawody/wyniki-zawodow"
        className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-zks-gold-bright"
      >
        <ArrowLeft className="h-4 w-4" />
        Wszystkie wyniki
      </Link>

      <header className="zks-card rounded-2xl p-6 sm:p-8">
        <p className="zks-label">Wyniki zawodów</p>
        <h1 className="mt-3 font-[family-name:var(--font-heading)] text-3xl font-bold uppercase text-white sm:text-4xl">
          {event.event_title}
        </h1>
        <p className="mt-3 text-base text-zks-text-muted">
          {event.event_date ? formatEventDate(event.event_date) : "Data w trakcie uzupełniania"}
          {event.location ? ` · ${event.location}` : ""}
          {` · ${resultCountLabel(event.results.length)}`}
        </p>
        {event.club_place ? (
          <p className="mt-4 text-base font-semibold text-zks-gold-bright">
            {clubPlaceLabel(event.club_place)}
            {event.club_points ? ` · ${event.club_points} pkt` : ""}
          </p>
        ) : null}
      </header>

      <div className="mt-6 flex flex-col gap-6">
        {groups.map((group) => (
          <section key={group.place} className="zks-card rounded-2xl p-6 sm:p-8">
            <h2 className="flex items-center gap-2 font-[family-name:var(--font-heading)] text-xl font-bold text-zks-gold-bright">
              <Trophy className="h-5 w-5" />
              {group.place === 99 ? "Bez miejsca" : placeLabel(group.place)}
            </h2>
            <ul className="mt-4 flex flex-col gap-3">
              {group.results.map((result) => (
                <li
                  key={result.id}
                  className="flex items-baseline justify-between gap-4 border-b border-zks-gold-mid/15 pb-3 text-left"
                >
                  <span className="text-lg text-white">{result.athlete_name}</span>
                  <span className="shrink-0 text-sm text-zks-text-muted">
                    {[
                      result.weight_class ? `${result.weight_class} kg` : "",
                      result.style || "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {event.source_url ? (
        <p className="mt-8 text-center text-xs text-zks-text-muted">
          Źródło:{" "}
          <a
            href={event.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-zks-gold-bright underline-offset-2 hover:underline"
          >
            wpis klubu na Facebooku
          </a>
        </p>
      ) : null}
    </article>
  );
}
