import { NextResponse } from "next/server";

import { removeParentUserFromDb, upsertParentUser } from "@/lib/parent-users-db";
import { decideAccountApproval } from "@/lib/users-admin-server";
import { getAdminFromRequest } from "@/lib/verify-admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await getAdminFromRequest(request);

  if (!admin) {
    return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
  }

  const { id } = await context.params;

  if (!id?.trim()) {
    return NextResponse.json({ error: "Brak identyfikatora konta." }, { status: 400 });
  }

  let body: { decision?: string };

  try {
    body = (await request.json()) as { decision?: string };
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane żądania." }, { status: 400 });
  }

  if (body.decision !== "zaakceptowane" && body.decision !== "odrzucone") {
    return NextResponse.json({ error: "Wybierz akceptację albo odrzucenie." }, { status: 400 });
  }

  try {
    const updated = await decideAccountApproval(id, body.decision);

    if (updated.uid) {
      if (body.decision === "zaakceptowane" && (updated.rola === "rodzic" || updated.rola === "zawodnik")) {
        await upsertParentUser({
          uid: updated.uid,
          email: updated.email,
          telefon: updated.telefon,
          imie: updated.imie,
          nazwisko: updated.nazwisko,
          rola: updated.rola,
        });
      }

      if (body.decision === "odrzucone") {
        await removeParentUserFromDb(updated.uid);
      }
    }

    return NextResponse.json({ ok: true, decyzja: body.decision });
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : "Nie udało się zapisać decyzji.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
