import { deleteField, doc, getDoc, updateDoc } from "firebase/firestore";

import { isUserRole } from "./user-roles";
import { getServerFirestore } from "./firestore-server";
import type { TrainingGroupId } from "./training-groups";

export type FirestoreUserRecord = {
  id: string;
  uid?: string;
  email?: string;
  telefon?: string;
  imie?: string;
  nazwisko?: string;
  rola?: string;
  grupaTreningowa?: TrainingGroupId;
  akceptacja?: string;
};

export async function getFirestoreUser(userDocId: string): Promise<FirestoreUserRecord | null> {
  const snapshot = await getDoc(doc(getServerFirestore(), "users", userDocId));

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...(snapshot.data() as Omit<FirestoreUserRecord, "id">),
  };
}

export async function updateUserRole(userDocId: string, rola: string) {
  if (!isUserRole(rola)) {
    throw new Error("Nieprawidłowa rola użytkownika.");
  }

  const existing = await getFirestoreUser(userDocId);

  if (!existing) {
    throw new Error("Nie znaleziono użytkownika.");
  }

  const updates: Record<string, unknown> = {
    rola,
    updatedAt: new Date(),
  };

  if (rola === "zawodnik") {
    if (!existing.grupaTreningowa) {
      updates.grupaTreningowa = "srednia";
    }
  } else {
    updates.grupaTreningowa = deleteField();
  }

  await updateDoc(doc(getServerFirestore(), "users", userDocId), updates);

  return {
    ...existing,
    rola,
    grupaTreningowa: rola === "zawodnik" ? existing.grupaTreningowa || "srednia" : undefined,
  };
}

export async function decideAccountApproval(
  userDocId: string,
  decision: "zaakceptowane" | "odrzucone"
) {
  const existing = await getFirestoreUser(userDocId);

  if (!existing) {
    throw new Error("Nie znaleziono konta.");
  }

  if (existing.akceptacja !== "oczekuje") {
    throw new Error("To konto nie czeka na akceptację.");
  }

  if (decision === "zaakceptowane") {
    await updateDoc(doc(getServerFirestore(), "users", userDocId), {
      akceptacja: "zaakceptowane",
      updatedAt: new Date(),
    });

    return { ...existing, akceptacja: "zaakceptowane" as const };
  }

  await updateDoc(doc(getServerFirestore(), "users", userDocId), {
    akceptacja: "odrzucone",
    rola: "gosc",
    updatedAt: new Date(),
  });

  return { ...existing, akceptacja: "odrzucone" as const, rola: "gosc" };
}
