import { NextResponse } from "next/server";

import { isMembershipPaymentMethod } from "@/lib/membership-payment-config";
import { reportParentMembershipFeePayment } from "@/lib/membership-fees-service";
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

    if (user.profile.rola === "gosc") {
      return NextResponse.json(
        { error: "Gość nie ma dostępu do płatności." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = (await request.json()) as { method?: string };
    const method = body.method;

    if (!method || !isMembershipPaymentMethod(method) || method === "cash") {
      return NextResponse.json({ error: "Niepoprawna metoda płatności." }, { status: 400 });
    }

    const result = await reportParentMembershipFeePayment(id, user.uid, method);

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
          error instanceof Error
            ? error.message
            : "Nie udało się zgłosić płatności.",
      },
      { status: 500 }
    );
  }
}
