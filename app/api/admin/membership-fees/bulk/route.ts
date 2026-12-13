import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import {
  bulkUpdateMembershipFeesAdmin,
  confirmParentReportedMembershipFee,
} from "@/lib/membership-fees-service";
import { isMembershipPaymentMethod } from "@/lib/membership-payment-config";
import { getAdminFromRequest } from "@/lib/verify-admin";

export async function POST(request: Request) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const body = (await request.json()) as {
      ids?: unknown;
      action?: unknown;
      paymentMethod?: unknown;
    };

    if (!Array.isArray(body.ids) || body.ids.some((id) => typeof id !== "string")) {
      return NextResponse.json({ error: "Podaj listę składek." }, { status: 400 });
    }

    if (body.action === "confirm-reports") {
      let updatedCount = 0;

      for (const id of body.ids) {
        await confirmParentReportedMembershipFee(id, admin.localId);
        updatedCount += 1;
      }

      revalidatePath("/admin/skladki");
      revalidatePath("/panel-rodzica/skladki");

      return NextResponse.json({ ok: true, updatedCount });
    }

    if (body.action !== "paid" && body.action !== "unpaid") {
      return NextResponse.json({ error: "Niepoprawna akcja." }, { status: 400 });
    }

    let paymentMethod: "cash" | "transfer" | undefined;

    if (body.action === "paid") {
      if (body.paymentMethod == null || body.paymentMethod === "") {
        paymentMethod = "cash";
      } else if (
        typeof body.paymentMethod === "string" &&
        isMembershipPaymentMethod(body.paymentMethod) &&
        (body.paymentMethod === "cash" || body.paymentMethod === "transfer")
      ) {
        paymentMethod = body.paymentMethod;
      } else {
        return NextResponse.json({ error: "Niepoprawna metoda płatności." }, { status: 400 });
      }
    }

    const result = await bulkUpdateMembershipFeesAdmin(body.ids, body.action, admin.localId, {
      paymentMethod,
    });

    revalidatePath("/admin/skladki");
    revalidatePath("/panel-rodzica/skladki");

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Nie udało się zaktualizować składek.",
      },
      { status: 500 }
    );
  }
}
