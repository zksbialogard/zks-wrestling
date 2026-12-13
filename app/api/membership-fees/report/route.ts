import { NextResponse } from "next/server";

import { isMembershipPaymentMethod } from "@/lib/membership-payment-config";
import { reportParentFamilyPayment } from "@/lib/membership-fees-service";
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

    const body = (await request.json()) as { feeIds?: unknown; method?: string };

    if (!Array.isArray(body.feeIds) || body.feeIds.some((id) => typeof id !== "string")) {
      return NextResponse.json({ error: "Podaj składki do zgłoszenia." }, { status: 400 });
    }

    if (!body.method || !isMembershipPaymentMethod(body.method)) {
      return NextResponse.json({ error: "Niepoprawna metoda płatności." }, { status: 400 });
    }

    const result = await reportParentFamilyPayment(body.feeIds, user.uid, body.method);

    return NextResponse.json({ ok: true, notified: result.notified, count: result.fees.length });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Nie udało się zgłosić płatności.",
      },
      { status: 500 }
    );
  }
}
