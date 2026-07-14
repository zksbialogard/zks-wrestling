import { NextResponse } from "next/server";

import { recordAppVisit } from "@/lib/app-visit-stats";
import { todayDateKey } from "@/lib/daily-visits-utils";

export async function POST() {
  try {
    await recordAppVisit(todayDateKey());
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("app-visits record error:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
