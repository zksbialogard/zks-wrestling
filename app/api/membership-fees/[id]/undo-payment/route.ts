import { NextResponse } from "next/server";

import { undoParentMembershipFeePayment } from "@/lib/membership-fees-service";
import { parentPaymentAccessError } from "@/lib/parent-payment-access";
import { getUserFromRequest } from "@/lib/verify-admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Brak autoryzacji." }, { status: 401 });
    }

    const denied = parentPaymentAccessError(user.profile.rola);

    if (denied) {
      return NextResponse.json({ error: denied }, { status: 403 });
    }

    const { id } = await context.params;
    const result = await undoParentMembershipFeePayment(id, user.uid);

    return NextResponse.json({
      ok: true,
      notified: result.notified,
      fee: result.fee,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Nie udało się cofnąć płatności.",
      },
      { status: 500 }
    );
  }
}
