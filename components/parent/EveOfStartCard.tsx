import Link from "next/link";

import type { buildEveOfStartCard } from "@/lib/eve-of-start";

type EveCard = NonNullable<ReturnType<typeof buildEveOfStartCard>>;

export default function EveOfStartCard({ card }: { card: EveCard }) {
  return (
    <section className="zks-card zks-card-pad">
      <p className="zks-label">Jutro start</p>
      <h2 className="mt-2 font-[family-name:var(--font-heading)] text-xl font-bold uppercase text-white">
        {card.title}
      </h2>
      <dl className="mt-4 flex flex-col gap-2 text-sm">
        <div>
          <dt className="text-zks-text-muted">Adres</dt>
          <dd className="text-white">{card.address}</dd>
        </div>
        <div>
          <dt className="text-zks-text-muted">Zbiórka</dt>
          <dd className="text-white">
            {card.meetingTime
              ? `o ${card.meetingTime}`
              : "Godzina jest w komunikacie klubu."}
          </dd>
        </div>
        <div>
          <dt className="text-zks-text-muted">Waga</dt>
          <dd className="text-white">
            {card.weights.map((child) => `${child.name} — ${child.weight} kg`).join(", ")}
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-sm text-zks-text-muted">Zabierz ze sobą</p>
      <ul className="mt-1 flex flex-col gap-1 text-sm text-white">
        {card.packing.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <Link href={`/zawody/${card.eventId}`} className="zks-btn-primary mt-4 inline-flex px-4 py-2 text-xs">
        Szczegóły startu
      </Link>
    </section>
  );
}
