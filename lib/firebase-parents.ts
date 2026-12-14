import { coercePhoneValue } from "./messaging";
import { isAccountApproved } from "./account-approval";
import type { ParentUser } from "./parent-users-db";

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyCuYZKXiIZytN49RrgGc4gWJQy8fYcUGik",
  projectId: "zks-bialogard",
};

type FirestoreField = {
  stringValue?: string;
  integerValue?: string;
};

function readField(fields: Record<string, FirestoreField>, key: string) {
  const value = fields[key];
  if (!value) return undefined;
  if (value.stringValue !== undefined) return value.stringValue;
  if (value.integerValue !== undefined) return value.integerValue;
  return undefined;
}

function parseUserFromDocument(
  document: {
    name: string;
    fields?: Record<string, FirestoreField>;
  },
  expectedRole: string
): ParentUser | null {
  const fields = document.fields || {};
  const uid = fields.uid?.stringValue?.trim();
  const rola = fields.rola?.stringValue?.trim();
  const akceptacja = fields.akceptacja?.stringValue;

  if (!uid || rola !== expectedRole || !isAccountApproved(akceptacja)) {
    return null;
  }

  return {
    uid,
    email: readField(fields, "email"),
    telefon: coercePhoneValue(readField(fields, "telefon")) || undefined,
    imie: readField(fields, "imie"),
    nazwisko: readField(fields, "nazwisko"),
    rola,
  };
}

function parseParentFromDocument(document: {
  name: string;
  fields?: Record<string, FirestoreField>;
}): ParentUser | null {
  return parseUserFromDocument(document, "rodzic");
}

function parseAdminFromDocument(document: {
  name: string;
  fields?: Record<string, FirestoreField>;
}): ParentUser | null {
  return parseUserFromDocument(document, "admin");
}

function firestoreHeaders(idToken?: string) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Goog-Api-Key": firebaseConfig.apiKey,
  };

  if (idToken) {
    headers.Authorization = `Bearer ${idToken}`;
  }

  return headers;
}

export async function fetchParentUsersFromFirestore(idToken?: string): Promise<ParentUser[]> {
  try {
    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents:runQuery`,
      {
        method: "POST",
        headers: firestoreHeaders(idToken),
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "users" }],
            where: {
              fieldFilter: {
                field: { fieldPath: "rola" },
                op: "EQUAL",
                value: { stringValue: "rodzic" },
              },
            },
          },
        }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.error("fetchParentUsersFromFirestore:", response.status);
      return [];
    }

    const rows = (await response.json()) as Array<{
      document?: {
        name: string;
        fields?: Record<string, FirestoreField>;
      };
    }>;

    const parents: ParentUser[] = [];

    for (const row of rows) {
      if (!row.document) {
        continue;
      }

      const parent = parseParentFromDocument(row.document);

      if (parent) {
        parents.push(parent);
      }
    }

    return parents;
  } catch (error) {
    console.error("fetchParentUsersFromFirestore:", error);
    return [];
  }
}

export async function fetchAdminUsersFromFirestore(): Promise<ParentUser[]> {
  try {
    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents:runQuery`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": firebaseConfig.apiKey,
        },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "users" }],
            where: {
              fieldFilter: {
                field: { fieldPath: "rola" },
                op: "EQUAL",
                value: { stringValue: "admin" },
              },
            },
          },
        }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.error("fetchAdminUsersFromFirestore:", response.status);
      return [];
    }

    const rows = (await response.json()) as Array<{
      document?: {
        name: string;
        fields?: Record<string, FirestoreField>;
      };
    }>;

    const admins: ParentUser[] = [];

    for (const row of rows) {
      if (!row.document) {
        continue;
      }

      const admin = parseAdminFromDocument(row.document);

      if (admin) {
        admins.push(admin);
      }
    }

    return admins;
  } catch (error) {
    console.error("fetchAdminUsersFromFirestore:", error);
    return [];
  }
}
