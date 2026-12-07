import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { isMembershipFeeStatus } from "@/lib/membership-fee-types";
import { isMembershipPaymentMethod } from "@/lib/membership-payment-config";
import {
  confirmParentReportedMembershipFee,
  dismissParentReportedMembershipFee,
  updateMembershipFeeAdminStatus,
} from "@/lib/membership-fees-service";
import { getAdminFromRequest } from "@/lib/verify-admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const { id } = await context.params;
    const body = (await request.json()) as {
      status?: string;
      paidNote?: string;
      paymentMethod?: string;
      confirmReport?: boolean;
      dismissReport?: boolean;
    };

    if (body.confirmReport) {
      const fee = await confirmParentReportedMembershipFee(id, admin.localId);
      revalidatePath("/admin/skladki");
      revalidatePath("/panel-rodzica/skladki");
      return NextResponse.json({ ok: true, fee });
    }

    if (body.dismissReport) {
      const fee = await dismissParentReportedMembershipFee(id);
      revalidatePath("/admin/skladki");
      revalidatePath("/panel-rodzica/skladki");
      return NextResponse.json({ ok: true, fee });
    }

    const status = body.status;

    if (!status || !isMembershipFeeStatus(status)) {
      return NextResponse.json({ error: "Niepoprawny status składki." }, { status: 400 });
    }

    const paymentMethod =
      body.paymentMethod && isMembershipPaymentMethod(body.paymentMethod)
        ? body.paymentMethod
        : undefined;

    const fee = await updateMembershipFeeAdminStatus(
      id,
      status,
      admin.localId,
      {
        paidNote: body.paidNote?.trim() || null,
        paymentMethod,
      }
    );

    revalidatePath("/admin/skladki");
    revalidatePath("/panel-rodzica/skladki");

    return NextResponse.json({ ok: true, fee });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Nie udało się zaktualizować składki.",
      },
      { status: 500 }
    );
  }
}
