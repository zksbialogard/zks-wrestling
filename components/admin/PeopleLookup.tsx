"use client";

import { useEffect, useMemo, useState } from "react";
import { Phone, Search } from "lucide-react";

import { auth } from "@/lib/firebase";
import {
  phoneCallHref,
  searchPeopleDirectory,
  type PeopleDirectoryPerson,
} from "@/lib/people-directory";

export default function PeopleLookup() {
  const [people, setPeople] = useState<PeopleDirectoryPerson[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const user = auth.currentUser;
        if (!user) {
          return;
        }

        const token = await user.getIdToken();
        const response = await fetch("/api/admin/people-directory", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (!cancelled && response.ok) {
          setPeople(result.people || []);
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

  const matches = useMemo(() => searchPeopleDirectory(people, query), [people, query]);

  return (
    <section className="zks-card zks-card-pad">
      <label className="block text-sm font-medium text-white" htmlFor="people-lookup">
        Szukaj osoby
      </label>
      <div className="relative mt-3">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zks-gold-mid" />
        <input
          id="people-lookup"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nazwisko dziecka albo rodzica"
          className="w-full rounded-xl border border-zks-gold-mid/30 bg-zks-black py-3 pl-11 pr-4 text-sm text-white outline-none focus:border-zks-gold-bright"
        />
      </div>
      {loading ? (
        <p className="mt-3 text-sm text-zks-text-muted">Ładowanie kartoteki...</p>
      ) : query.trim().length >= 2 && matches.length === 0 ? (
        <p className="mt-3 text-sm text-zks-text-muted">Nie ma takiej osoby.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {matches.map((person) => {
            const callHref = phoneCallHref(person.phone);

            return (
              <li key={person.id} className="rounded-xl border border-zks-gold-mid/20 px-4 py-3">
                <p className="font-semibold text-white">{person.name}</p>
                {person.parentName ? (
                  <p className="text-sm text-zks-text-muted">Rodzic: {person.parentName}</p>
                ) : null}
                {callHref ? (
                  <a
                    href={callHref}
                    className="mt-1 inline-flex items-center gap-2 text-sm text-zks-gold-bright"
                  >
                    <Phone className="h-4 w-4" />
                    {person.phone}
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-zks-text-muted">Brak telefonu rodzica</p>
                )}
                <p className="mt-1 text-sm text-zks-text">
                  {person.unpaidLabel || "Składki rozliczone"}
                  {person.nextStart ? ` · ${person.nextStart}` : ""}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
