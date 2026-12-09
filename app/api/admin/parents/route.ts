import { NextResponse } from "next/server";

import { fetchParentUsersFromFirestore } from "@/lib/firebase-parents";
import { listParentUsersFromDb, upsertParentUsers, type ParentUser } from "@/lib/parent-users-db";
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
        email: user.email || existing?.email,
        telefon: user.telefon || existing?.telefon,
        imie: user.imie || existing?.imie,
        nazwisko: user.nazwisko || existing?.nazwisko,
        rola: "rodzic",
      });
    }
  }

  return Array.from(merged.values()).sort((a, b) =>
    `${a.nazwisko || ""} ${a.imie || ""}`.localeCompare(
      `${b.nazwisko || ""} ${b.imie || ""}`,
      "pl"
    )
  );
}

export async function GET(request: Request) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const [fromFirestore, fromDb] = await Promise.all([
      fetchParentUsersFromFirestore(admin.token),
      listParentUsersFromDb(),
    ]);

    const parents = mergeParents([fromDb, fromFirestore]);

    if (fromFirestore.length) {
      await upsertParentUsers(fromFirestore);
    }

    return NextResponse.json({ ok: true, parents });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Nie udało się pobrać listy rodziców." },
      { status: 500 }
    );
  }
}
