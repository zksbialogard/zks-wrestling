import { NextResponse } from "next/server";

import { getEvents } from "@/lib/events-server";
import { fetchParentUsersFromFirestore } from "@/lib/firebase-parents";
import { listUnpaidMembershipFees } from "@/lib/membership-fees-db";
import { buildPeopleDirectory } from "@/lib/people-directory";
import { listParentUsersFromDb, type ParentUser } from "@/lib/parent-users-db";
import { listAllRegistrations } from "@/lib/registrations-db";
import { getAdminFromRequest } from "@/lib/verify-admin";

function mergeParents(lists: ParentUser[][]) {
  const merged = new Map<string, ParentUser>();

  for (const list of lists) {
    for (const user of list) {
      if (!user.uid || (user.rola && user.rola !== "rodzic")) {
        continue;
      }

      const existing = merged.get(user.uid);
      merged.set(user.uid, {
        ...existing,
        ...user,
        telefon: user.telefon || existing?.telefon,
        imie: user.imie || existing?.imie,
        nazwisko: user.nazwisko || existing?.nazwisko,
      });
    }
  }

  return Array.from(merged.values());
}

export async function GET(request: Request) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const [fromDb, fromFirestore, fees, registrations, events] = await Promise.all([
      listParentUsersFromDb(),
      fetchParentUsersFromFirestore(admin.token),
      listUnpaidMembershipFees(),
      listAllRegistrations(),
      getEvents(),
    ]);

    const people = buildPeopleDirectory({
      parents: mergeParents([fromDb, fromFirestore]),
      fees,
      registrations,
      events,
    });

    return NextResponse.json({ ok: true, people });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Nie udało się wczytać kartoteki." },
      { status: 500 }
    );
  }
}
