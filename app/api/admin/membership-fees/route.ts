import { NextResponse } from "next/server";

import { getMembershipFeeAdminOverview } from "@/lib/membership-fees-service";
import { currentPeriodMonth } from "@/lib/membership-fee-types";
import { getAdminFromRequest } from "@/lib/verify-admin";

export async function GET(request: Request) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const periodMonth = searchParams.get("period") || currentPeriodMonth();
    const overview = await getMembershipFeeAdminOverview(periodMonth, admin.token);

    return NextResponse.json({ ok: true, ...overview });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Nie udało się pobrać składek członkowskich." },
      { status: 500 }
    );
  }
}
