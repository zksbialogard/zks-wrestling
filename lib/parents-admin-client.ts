import { collection, getDocs } from "firebase/firestore";

import { auth, db } from "./firebase";

async function getAdminAuthHeader() {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Musisz być zalogowany jako administrator.");
  }

  const token = await user.getIdToken();

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

export type AdminParentItem = {
  uid: string;
  email?: string;
  telefon?: string;
  imie?: string;
  nazwisko?: string;
  rola?: string;
};

export function parentDisplayName(parent: Pick<AdminParentItem, "imie" | "nazwisko" | "email">) {
  const name = `${parent.imie || ""} ${parent.nazwisko || ""}`.trim();
  return name || parent.email || "Rodzic";
}

export async function fetchAdminParents() {
  const headers = await getAdminAuthHeader();
  const response = await fetch("/api/admin/parents", { headers });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się pobrać listy rodziców.");
  }

  return result.parents as AdminParentItem[];
}

export async function sendAdminParentNotification(input: {
  uids: string[];
  title: string;
  body: string;
}) {
  const headers = await getAdminAuthHeader();
  const response = await fetch("/api/admin/parents/notify", {
    method: "POST",
    headers,
    body: JSON.stringify({
      uids: input.uids,
      title: input.title,
      message: input.body,
    }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się wysłać powiadomienia.");
  }

  return result as { ok: true; sent: number; pushSent: number };
}

export async function syncParentsFromFirebaseToSupabase() {
  const snapshot = await getDocs(collection(db, "users"));
  const parents = snapshot.docs
    .map((item) => {
      const data = item.data();
      return {
        uid: (data.uid as string) || item.id,
        email: data.email as string | undefined,
        telefon: data.telefon as string | undefined,
        imie: data.imie as string | undefined,
        nazwisko: data.nazwisko as string | undefined,
        rola: data.rola as string | undefined,
      };
    })
    .filter((user) => user.uid && user.rola === "rodzic");

  if (!parents.length) {
    throw new Error("W Firebase nie ma użytkowników z rolą „rodzic”.");
  }

  const headers = await getAdminAuthHeader();
  const response = await fetch("/api/admin/parents/import", {
    method: "POST",
    headers,
    body: JSON.stringify({ parents }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się zsynchronizować rodziców.");
  }

  return result.count as number;
}
