import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { deleteMembershipParticipant } from "@/lib/membership-participants-db";
import { getAdminFromRequest } from "@/lib/verify-admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const admin = await getAdminFromRequest(_request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const { id } = await context.params;
    await deleteMembershipParticipant(id);
    revalidatePath("/admin/skladki");

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Nie udało się usunąć uczestnika." },
      { status: 500 }
    );
  }
}
