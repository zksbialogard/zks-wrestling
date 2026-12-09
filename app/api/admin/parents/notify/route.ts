import { NextResponse } from "next/server";

import { fetchParentUsersFromFirestore } from "@/lib/firebase-parents";
import { createNotificationRecordsBulk } from "@/lib/notifications-db";
import { listParentUsersFromDb, type ParentUser } from "@/lib/parent-users-db";
import { getAdminFromRequest } from "@/lib/verify-admin";
import { sendWebPushToUsers } from "@/lib/web-push-service";

export async function POST(request: Request) {
  try {
    const admin = await getAdminFromRequest(request);

    if (!admin) {
      return NextResponse.json({ error: "Brak uprawnień administratora." }, { status: 401 });
    }

    const body = (await request.json()) as {
      uids?: string[];
      title?: string;
      message?: string;
    };

    const title = body.title?.trim();
    const message = body.message?.trim();

    if (!title || !message) {
      return NextResponse.json({ error: "Podaj tytuł i treść powiadomienia." }, { status: 400 });
    }

    const [fromFirestore, fromDb] = await Promise.all([
      fetchParentUsersFromFirestore(admin.token),
      listParentUsersFromDb(),
    ]);

    const known = new Map<string, ParentUser>();

    for (const parent of [...fromDb, ...fromFirestore]) {
      if (parent.uid) {
        known.set(parent.uid, parent);
      }
    }

    const requested = (body.uids || []).map((uid) => uid.trim()).filter(Boolean);
    const targets = requested.length
      ? requested.filter((uid) => known.has(uid))
      : Array.from(known.keys());

    if (!targets.length) {
      return NextResponse.json(
        { error: "Brak rodziców do powiadomienia. Lista kont jest pusta." },
        { status: 400 }
      );
    }

    const saved = await createNotificationRecordsBulk(
      targets.map((uid) => ({
        user_uid: uid,
        type: "admin_message",
        title,
        body: message,
        link: "/panel-rodzica/powiadomienia",
        channels: ["in_app", "push"],
      }))
    );

    const push = await sendWebPushToUsers(targets, {
      title,
      body: message,
      url: "/panel-rodzica/powiadomienia",
    });

    return NextResponse.json({
      ok: true,
      sent: saved.created,
      pushSent: push.sent,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Nie udało się wysłać powiadomienia.",
      },
      { status: 500 }
    );
  }
}
