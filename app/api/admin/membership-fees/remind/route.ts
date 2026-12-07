import { NextResponse } from "next/server";

import { runMembershipFeeReminders } from "@/lib/membership-fees-service";
import { currentPeriodMonth } from "@/lib/membership-fee-types";
import { getAdminFromRequest } from "@/lib/verify-admin";

export async function POST(request: Request) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    let periodMonth = currentPeriodMonth();

    try {
      const body = (await request.json()) as { periodMonth?: string };
      if (body.periodMonth) {
        periodMonth = body.periodMonth.slice(0, 7);
      }
    } catch {
      // brak body
    }

    const result = await runMembershipFeeReminders({ periodMonth });

    return NextResponse.json({ ok: true, result });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Nie udało się wysłać przypomnień o składkach.",
      },
      { status: 500 }
    );
  }
}
