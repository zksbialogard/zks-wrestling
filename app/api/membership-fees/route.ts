import { NextResponse } from "next/server";

import { listMembershipFeesForParent } from "@/lib/membership-fees-db";
import {
  getWarsawCalendarParts,
  isMembershipPeriodAllowed,
} from "@/lib/membership-fee-types";
import { generateMembershipFeesForPeriod } from "@/lib/membership-fees-service";
import { parentPaymentAccessError } from "@/lib/parent-payment-access";
import { getUserFromRequest } from "@/lib/verify-admin";

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Brak autoryzacji." }, { status: 401 });
    }

    const denied = parentPaymentAccessError(user.profile.rola);

    if (denied) {
      return NextResponse.json({ error: denied }, { status: 403 });
    }

    const periodMonth = getWarsawCalendarParts().periodMonth;

    if (isMembershipPeriodAllowed(periodMonth)) {
      try {
        await generateMembershipFeesForPeriod(periodMonth);
      } catch (syncError) {
        console.error("membership fees parent sync:", syncError);
      }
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
