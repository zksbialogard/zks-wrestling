import { NextResponse } from "next/server";

import { listMembershipFeesForParent } from "@/lib/membership-fees-db";
import { getUserFromRequest } from "@/lib/verify-admin";

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Brak autoryzacji." }, { status: 401 });
    }

    if (user.profile.rola === "gosc") {
      return NextResponse.json(
        { error: "Gość nie ma dostępu do płatności." },
        { status: 403 }
      );
    }

    const fees = await listMembershipFeesForParent(user.uid);

    return NextResponse.json({ ok: true, fees });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Nie udało się pobrać składek członkowskich." },
      { status: 500 }
    );
  }
}
