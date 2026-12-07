import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import {
  parseParticipantText,
  parseParticipantUpload,
  type ParsedParticipantRow,
} from "@/lib/membership-list-import";
import { importMembershipParticipants } from "@/lib/membership-participants-service";
import { getAdminFromRequest } from "@/lib/verify-admin";

export async function POST(request: Request) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      const save = formData.get("save") === "true";

      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Wybierz plik Word, Excel lub TXT." }, { status: 400 });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const rows = await parseParticipantUpload(file.name, buffer);

      if (!rows.length) {
        return NextResponse.json(
          { error: "Nie znaleziono imion i nazwisk w pliku." },
          { status: 400 }
        );
      }

      if (!save) {
        return NextResponse.json({ ok: true, preview: true, rows, count: rows.length });
      }

      const result = await importMembershipParticipants(rows);
      revalidatePath("/admin/skladki");

      return NextResponse.json({ ok: true, preview: false, ...result });
    }

    const body = (await request.json()) as {
      text?: string;
      rows?: ParsedParticipantRow[];
      save?: boolean;
    };

    const rows =
      body.rows?.length && body.rows.every((row) => row.child_name && row.child_surname)
        ? body.rows
        : parseParticipantText(body.text || "");

    if (!rows.length) {
      return NextResponse.json(
        { error: "Nie znaleziono imion i nazwisk na liście." },
        { status: 400 }
      );
    }

    if (!body.save) {
      return NextResponse.json({ ok: true, preview: true, rows, count: rows.length });
    }

    const result = await importMembershipParticipants(rows);
    revalidatePath("/admin/skladki");

    return NextResponse.json({ ok: true, preview: false, ...result });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Import listy nie powiódł się." },
      { status: 500 }
    );
  }
}
