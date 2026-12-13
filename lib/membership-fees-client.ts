import { auth } from "./firebase";
import type { MembershipFeeRecord, MembershipFeeStatus } from "./membership-fee-types";
import type { MembershipPaymentMethod } from "./membership-payment-config";

async function getAuthHeader() {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Musisz być zalogowany.");
  }

  const token = await user.getIdToken();

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

export type MembershipFeeItem = MembershipFeeRecord;

export async function fetchMyMembershipFees() {
  const headers = await getAuthHeader();
  const response = await fetch("/api/membership-fees", { headers });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się pobrać składek.");
  }

  return result.fees as MembershipFeeItem[];
}

export async function reportMembershipFeePayment(
  feeIds: string[],
  method: MembershipPaymentMethod
) {
  const headers = await getAuthHeader();
  const response = await fetch("/api/membership-fees/report", {
    method: "POST",
    headers,
    body: JSON.stringify({ feeIds, method }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się zgłosić płatności.");
  }

  return result as { ok: true; notified: boolean; count: number };
}

export async function cancelMembershipFeeReport(feeIds: string[]) {
  const headers = await getAuthHeader();
  const response = await fetch("/api/membership-fees/cancel-report", {
    method: "POST",
    headers,
    body: JSON.stringify({ feeIds }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się cofnąć zgłoszenia.");
  }

  return result as { ok: true };
}

export async function undoMembershipFeePayment(feeId: string) {
  const headers = await getAuthHeader();
  const response = await fetch(`/api/membership-fees/${feeId}/undo-payment`, {
    method: "POST",
    headers,
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się cofnąć płatności.");
  }

  return result as { ok: true; notified: boolean };
}

export async function fetchAdminMembershipFees(periodMonth?: string) {
  const headers = await getAuthHeader();
  const url = periodMonth
    ? `/api/admin/membership-fees?period=${encodeURIComponent(periodMonth)}`
    : "/api/admin/membership-fees";

  const response = await fetch(url, { headers });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się pobrać składek.");
  }

  return result as {
    periodMonth: string;
    periodLabel: string;
    summary: {
      total: number;
      paid: number;
      unpaid: number;
      waived: number;
      pendingVerification: number;
      amountTotal: number;
      amountPaid: number;
      amountUnpaid: number;
    };
    fees: MembershipFeeItem[];
    syncWarning?: string | null;
  };
}

export async function syncAdminFeesFromRoster(
  periodMonth: string,
  children: Array<{
    id: string;
    imie: string;
    nazwisko: string;
    parentUid?: string | null;
  }>
) {
  const headers = await getAuthHeader();
  const response = await fetch("/api/admin/membership-fees/sync-roster", {
    method: "POST",
    headers,
    body: JSON.stringify({ periodMonth, children }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się zapisać listy z aplikacji.");
  }

  return result as {
    fees: MembershipFeeItem[];
    summary: {
      total: number;
      paid: number;
      unpaid: number;
      waived: number;
      pendingVerification: number;
      amountTotal: number;
      amountPaid: number;
      amountUnpaid: number;
    };
    created: number;
  };
}

export async function generateAdminMembershipFees(periodMonth?: string) {
  const headers = await getAuthHeader();
  const response = await fetch("/api/admin/membership-fees/generate", {
    method: "POST",
    headers,
    body: JSON.stringify({ periodMonth }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się wygenerować składek.");
  }

  return result.result as {
    periodMonth: string;
    totalChildren: number;
    alreadyExisting: number;
    created: number;
  };
}

export async function bulkUpdateAdminMembershipFees(input: {
  ids: string[];
  action: "paid" | "unpaid";
  paymentMethod?: "cash" | "transfer";
}) {
  const headers = await getAuthHeader();
  const response = await fetch("/api/admin/membership-fees/bulk", {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się zaktualizować składek.");
  }

  return result as {
    ok: true;
    action: "paid" | "unpaid";
    paymentMethod: "cash" | "transfer" | null;
    fees: MembershipFeeItem[];
    updatedCount: number;
    skippedCount: number;
    failedCount: number;
    failures: { id: string; error: string }[];
  };
}

export async function updateAdminMembershipFeeStatus(
  id: string,
  status: MembershipFeeStatus,
  options?: { paidNote?: string; paymentMethod?: "cash" | "transfer" | "blik" }
) {
  const headers = await getAuthHeader();
  const response = await fetch(`/api/admin/membership-fees/${id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({
      status,
      paidNote: options?.paidNote,
      paymentMethod: options?.paymentMethod,
    }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się zaktualizować składki.");
  }

  return result.fee as MembershipFeeItem;
}

export async function confirmAdminMembershipFeeReport(id: string) {
  const headers = await getAuthHeader();
  const response = await fetch(`/api/admin/membership-fees/${id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ confirmReport: true }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się potwierdzić opłaty.");
  }

  return result.fee as MembershipFeeItem;
}

export async function confirmAdminMembershipFeeReports(ids: string[]) {
  const headers = await getAuthHeader();
  const response = await fetch("/api/admin/membership-fees/bulk", {
    method: "POST",
    headers,
    body: JSON.stringify({ ids, action: "confirm-reports" }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się potwierdzić wpłat.");
  }

  return result as { updatedCount: number };
}

export async function dismissAdminMembershipFeeReport(id: string) {
  const headers = await getAuthHeader();
  const response = await fetch(`/api/admin/membership-fees/${id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ dismissReport: true }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się odrzucić zgłoszenia.");
  }

  return result.fee as MembershipFeeItem;
}

export async function sendAdminMembershipReminders(periodMonth?: string) {
  const headers = await getAuthHeader();
  const response = await fetch("/api/admin/membership-fees/remind", {
    method: "POST",
    headers,
    body: JSON.stringify({ periodMonth }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się wysłać przypomnień.");
  }

  return result.result as {
    periodMonth: string;
    checked: number;
    notificationsSent: number;
  };
}

export type MembershipParticipantItem = {
  id: string;
  child_name: string;
  child_surname: string;
  child_id?: string | null;
  parent_uid?: string | null;
  active: boolean;
  source: "manual" | "import" | "app";
  notes?: string | null;
};

export async function fetchAdminMembershipParticipants(activeOnly = false) {
  const headers = await getAuthHeader();
  const url = activeOnly
    ? "/api/admin/membership-participants?active=1"
    : "/api/admin/membership-participants";
  const response = await fetch(url, { headers });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się pobrać listy uczestników.");
  }

  return result as {
    participants: MembershipParticipantItem[];
    total: number;
    withApp: number;
    withoutApp: number;
  };
}

export async function previewMembershipParticipantsImport(file: File) {
  const user = auth.currentUser;
  if (!user) throw new Error("Musisz być zalogowany.");

  const token = await user.getIdToken();
  const formData = new FormData();
  formData.append("file", file);
  formData.append("save", "false");

  const response = await fetch("/api/admin/membership-participants/import", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się odczytać pliku.");
  }

  return result.rows as Array<{ child_name: string; child_surname: string; notes?: string }>;
}

export async function saveMembershipParticipantsImport(
  rows: Array<{ child_name: string; child_surname: string; notes?: string }>
) {
  const headers = await getAuthHeader();
  const response = await fetch("/api/admin/membership-participants/import", {
    method: "POST",
    headers,
    body: JSON.stringify({ rows, save: true }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się zapisać listy.");
  }

  return result as {
    imported: number;
    added: number;
    updated: number;
    linkedToApp: number;
    withoutApp: number;
  };
}

export async function addAdminMembershipParticipant(input: {
  child_name: string;
  child_surname: string;
  notes?: string;
}) {
  const headers = await getAuthHeader();
  const response = await fetch("/api/admin/membership-participants", {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się dodać uczestnika.");
  }

  return result as {
    participant: MembershipParticipantItem;
    created: boolean;
    updated: boolean;
    linkedToApp: boolean;
  };
}

export async function updateAdminMembershipParticipant(input: {
  id: string;
  child_name?: string;
  child_surname?: string;
  notes?: string;
  active?: boolean;
}) {
  const headers = await getAuthHeader();
  const response = await fetch("/api/admin/membership-participants", {
    method: "PATCH",
    headers,
    body: JSON.stringify(input),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się zaktualizować uczestnika.");
  }

  return result.participant as MembershipParticipantItem;
}

export async function deleteAdminMembershipParticipant(id: string) {
  const headers = await getAuthHeader();
  const response = await fetch(`/api/admin/membership-participants/${id}`, {
    method: "DELETE",
    headers,
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się usunąć uczestnika.");
  }
}

export async function syncAdminMembershipParticipantsFromApp() {
  const headers = await getAuthHeader();
  const response = await fetch("/api/admin/membership-participants", {
    method: "POST",
    headers,
    body: JSON.stringify({ action: "sync-app" }),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Synchronizacja nie powiodła się.");
  }

  return result.result as {
    totalInApp: number;
    added: number;
    updated: number;
    synced: number;
  };
}

export async function previewAdminMembershipParticipantsFromApp() {
  const headers = await getAuthHeader();
  const response = await fetch("/api/admin/membership-participants?preview=app", { headers });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Nie udało się pobrać podglądu z aplikacji.");
  }

  return result.preview as {
    totalInApp: number;
    alreadyOnList: number;
    newToAdd: number;
    rows: Array<{
      child_id: string;
      child_name: string;
      child_surname: string;
      parent_uid: string;
      onList: boolean;
      participantId: string | null;
    }>;
  };
}
