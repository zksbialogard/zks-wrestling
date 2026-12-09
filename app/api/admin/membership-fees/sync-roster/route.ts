import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { countMembershipFeesByStatus, listMembershipFeesForPeriod } from "@/lib/membership-fees-db";
import { formatPeriodMonthLabel, isMembershipPeriodAllowed } from "@/lib/membership-fee-types";
import { generateFeesFromAdminRoster } from "@/lib/membership-fees-service";
import { getAdminFromRequest } from "@/lib/verify-admin";

export async function POST(request: Request) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const body = (await request.json()) as {
      periodMonth?: string;
      children?: Array<{
        id?: string;
        imie?: string;
        nazwisko?: string;
        parentUid?: string | null;
      }>;
    };

    const periodMonth = (body.periodMonth || "").slice(0, 7);

    if (!isMembershipPeriodAllowed(periodMonth)) {
      return NextResponse.json(
        { error: `Składki obowiązują od września 2026 (${formatPeriodMonthLabel(periodMonth)}).` },
        { status: 400 }
      );
    }

    const children = (body.children || [])
      .map((child) => ({
        id: String(child.id || "").trim(),
        imie: String(child.imie || "").trim(),
        nazwisko: String(child.nazwisko || "").trim(),
        parentUid: child.parentUid || null,
      }))
      .filter((child) => child.id && child.imie && child.nazwisko);

    const generated = await generateFeesFromAdminRoster(periodMonth, children);
    const fees = await listMembershipFeesForPeriod(periodMonth);
    const summary = await countMembershipFeesByStatus(periodMonth);

    revalidatePath("/admin/skladki");
    revalidatePath("/panel-rodzica/skladki");

    return NextResponse.json({
      ok: true,
      created: generated.created,
      fees,
      summary,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Nie udało się zapisać listy z aplikacji.",
      },
      { status: 500 }
    );
  }
}
