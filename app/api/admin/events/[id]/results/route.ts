import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import {
  listResultsForEvent,
  publishEventResults,
  upsertEventResults,
} from "@/lib/competition-results-db";
import type { CompetitionResultInput } from "@/lib/competition-results-types";
import { publishResultsNews } from "@/lib/event-results-publish";
import { createSupabaseAdmin } from "@/lib/supabase";
import { getAdminFromRequest } from "@/lib/verify-admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const admin = await getAdminFromRequest(_request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const { id } = await context.params;
    const results = await listResultsForEvent(id);

    return NextResponse.json({ ok: true, results });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Nie udało się pobrać wyników." }, { status: 500 });
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const rows = (body.results || []) as CompetitionResultInput[];

    const results = await upsertEventResults(id, rows);

    return NextResponse.json({ ok: true, results });
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : "Nie udało się zapisać wyników.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();

    if (body.action !== "publish") {
      return NextResponse.json({ error: "Nieobsługiwana akcja." }, { status: 400 });
    }

    const results = await publishEventResults(id);
    const supabase = createSupabaseAdmin();
    const { data: event } = await supabase
      .from("events")
      .select("title, event_date, location")
      .eq("id", id)
      .maybeSingle();

    let news: { updated: boolean; pushSent: number; title: string } | null = null;

    if (event?.title) {
      news = await publishResultsNews({
        title: event.title,
        eventDate: event.event_date,
        location: event.location,
        athletes: results.map((row) => ({
          athlete_name: row.athlete_name,
          weight_class: row.weight_class,
          place: row.place,
        })),
        images: body.images,
        notify: body.notify !== false,
      });
    }

    revalidatePath("/zawody/wyniki-zawodow");
    revalidatePath("/panel-rodzica/wyniki");
    revalidatePath("/aktualnosci");
    revalidatePath("/");
    revalidatePath("/panel-rodzica/klub");

    const newsNote = news
      ? news.updated
        ? " Zaktualizowano aktualność."
        : " Dodano aktualność."
      : "";
    const pushNote =
      body.notify === false
        ? ""
        : ` Powiadomienie na telefon: ${news?.pushSent ?? 0}.`;

    return NextResponse.json({
      ok: true,
      results,
      news,
      message: `Opublikowano ${results.length} wyników.${newsNote}${pushNote}`,
    });
  } catch (error) {
    console.error(error);
    const message =
      error instanceof Error ? error.message : "Nie udało się opublikować wyników.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
