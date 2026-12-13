import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import {
  listMembershipParticipantsStrict,
  updateMembershipParticipant,
} from "@/lib/membership-participants-db";
import {
  addMembershipParticipantManual,
  previewMembershipParticipantsFromApp,
  removeMembershipParticipantFromFees,
  syncMembershipParticipantsFromApp,
} from "@/lib/membership-participants-service";
import { getAdminFromRequest } from "@/lib/verify-admin";

export async function GET(request: Request) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const url = new URL(request.url);
    const activeOnly = url.searchParams.get("active") === "1";
    const previewApp = url.searchParams.get("preview") === "app";

    if (previewApp) {
      const preview = await previewMembershipParticipantsFromApp();
      return NextResponse.json({ ok: true, preview });
    }

    const participants = (await listMembershipParticipantsStrict()).filter((item) =>
      activeOnly ? item.active : true
    );

    return NextResponse.json({
      ok: true,
      participants,
      total: participants.length,
      withApp: participants.filter((item) => Boolean(item.parent_uid)).length,
      withoutApp: participants.filter((item) => !item.parent_uid).length,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Nie udało się pobrać listy." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const body = (await request.json()) as {
      action?: string;
      child_name?: string;
      child_surname?: string;
      notes?: string;
      active?: boolean;
    };

    if (body.action === "sync-app") {
      const result = await syncMembershipParticipantsFromApp();
      revalidatePath("/admin/skladki");
      return NextResponse.json({ ok: true, result });
    }

    const childName = body.child_name?.trim();
    const childSurname = body.child_surname?.trim();

    if (!childName || !childSurname) {
      return NextResponse.json(
        { error: "Podaj imię i nazwisko uczestnika." },
        { status: 400 }
      );
    }

    const result = await addMembershipParticipantManual({
      child_name: childName,
      child_surname: childSurname,
      notes: body.notes?.trim() || null,
      active: body.active ?? true,
    });

    revalidatePath("/admin/skladki");

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Nie udało się zapisać uczestnika." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const body = (await request.json()) as {
      id?: string;
      child_name?: string;
      child_surname?: string;
      notes?: string;
      active?: boolean;
    };

    if (!body.id) {
      return NextResponse.json({ error: "Brak identyfikatora uczestnika." }, { status: 400 });
    }

    if (body.active === false) {
      const removed = await removeMembershipParticipantFromFees(body.id);
      revalidatePath("/admin/skladki");
      revalidatePath("/panel-rodzica/skladki");
      return NextResponse.json({ ok: true, ...removed });
    }

    const participant = await updateMembershipParticipant(body.id, {
      child_name: body.child_name?.trim(),
      child_surname: body.child_surname?.trim(),
      notes: body.notes?.trim(),
      active: body.active,
    });

    revalidatePath("/admin/skladki");

    return NextResponse.json({ ok: true, participant });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Nie udało się zaktualizować." },
      { status: 500 }
    );
  }
}
