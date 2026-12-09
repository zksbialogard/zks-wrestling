import { collection, getDocs } from "firebase/firestore";

import { getParentUids } from "@/lib/children-identity";
import { db } from "@/lib/firebase";
import type { AdminParentItem } from "@/lib/parents-admin-client";

export type AdminRosterChild = {
  id: string;
  imie: string;
  nazwisko: string;
  parentUid: string | null;
};

export type AdminClubRoster = {
  children: AdminRosterChild[];
  parents: AdminParentItem[];
};

export async function loadAdminClubRoster(): Promise<AdminClubRoster> {
  const [childrenSnapshot, usersSnapshot] = await Promise.all([
    getDocs(collection(db, "children")),
    getDocs(collection(db, "users")),
  ]);

  const children = childrenSnapshot.docs
    .map((item) => {
      const data = item.data() as {
        imie?: string;
        nazwisko?: string;
        parentUid?: string;
        parentUids?: string[];
      };
      const parentUids = getParentUids({
        parentUid: data.parentUid,
        parentUids: data.parentUids,
      });

      return {
        id: item.id,
        imie: String(data.imie || "").trim(),
        nazwisko: String(data.nazwisko || "").trim(),
        parentUid: parentUids[0] || null,
      };
    })
    .filter((child) => child.imie && child.nazwisko)
    .sort((a, b) =>
      `${a.nazwisko} ${a.imie}`.localeCompare(`${b.nazwisko} ${b.imie}`, "pl")
    );

  const parents = usersSnapshot.docs
    .map((item) => {
      const data = item.data() as {
        uid?: string;
        email?: string;
        telefon?: string;
        imie?: string;
        nazwisko?: string;
        rola?: string;
      };

      return {
        uid: data.uid || item.id,
        email: data.email,
        telefon: data.telefon,
        imie: data.imie,
        nazwisko: data.nazwisko,
        rola: data.rola,
      } satisfies AdminParentItem;
    })
    .filter((parent) => parent.rola === "rodzic" && parent.uid)
    .sort((a, b) =>
      `${a.nazwisko || ""} ${a.imie || ""}`.localeCompare(
        `${b.nazwisko || ""} ${b.imie || ""}`,
        "pl"
      )
    );

  return { children, parents };
}
