import { NextResponse } from "next/server";

import { cancelParentFamilyPaymentReport } from "@/lib/membership-fees-service";
import { parentPaymentAccessError } from "@/lib/parent-payment-access";
import { getUserFromRequest } from "@/lib/verify-admin";

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Brak autoryzacji." }, { status: 401 });
    }

    const denied = parentPaymentAccessError(user.profile.rola);

    if (denied) {
      return NextResponse.json({ error: denied }, { status: 403 });
    }

    const body = (await request.json()) as { feeIds?: unknown };

    if (!Array.isArray(body.feeIds) || body.feeIds.some((id) => typeof id !== "string")) {
      return NextResponse.json({ error: "Podaj zgłoszenie do cofnięcia." }, { status: 400 });
    }

    await cancelParentFamilyPaymentReport(body.feeIds, user.uid);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Nie udało się cofnąć zgłoszenia.",
      },
      { status: 500 }
    );
  }
}
