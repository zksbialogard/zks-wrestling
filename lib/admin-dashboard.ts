import { initializeApp, getApps } from "firebase/app";
import { collection, getDocs, getFirestore } from "firebase/firestore";

import {
  formatEventDate,
  getEventRegistrationStatus,
  type EventRegistrationStatus,
} from "./event-utils";
import type { Event } from "./events";
import { getEvents } from "./events-server";
import { listAllRegistrations } from "./registrations-db";
import { normalizeRegistrationStatus } from "./registration-types";

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyCuYZKXiIZytN49RrgGc4gWJQy8fYcUGik",
  authDomain: "zks-bialogard.firebaseapp.com",
  projectId: "zks-bialogard",
  storageBucket: "zks-bialogard.firebasestorage.app",
  messagingSenderId: "897189660264",
  appId: "1:897189660264:web:c337a84238c4d7e80f1ddd",
};

function getDb() {
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  return getFirestore(app);
}

type GuestLoginStatsDoc = {
  total?: number;
  today?: number;
  todayDate?: string;
};

async function fetchGuestLoginStatsDoc(): Promise<GuestLoginStatsDoc | null> {
  try {
    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/stats/guest_logins`,
      {
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": firebaseConfig.apiKey,
        },
        cache: "no-store",
      }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      console.error("fetchGuestLoginStatsDoc:", response.status);
      return null;
    }

    const data = (await response.json()) as {
      fields?: {
        total?: { integerValue?: string };
        today?: { integerValue?: string };
        todayDate?: { stringValue?: string };
      };
    };

    return {
      total: data.fields?.total?.integerValue
        ? Number(data.fields.total.integerValue)
        : undefined,
      today: data.fields?.today?.integerValue
        ? Number(data.fields.today.integerValue)
        : undefined,
      todayDate: data.fields?.todayDate?.stringValue,
    };
  } catch (error) {
    console.error("fetchGuestLoginStatsDoc:", error);
    return null;
  }
}

export type AdminDashboardEvent = {
  id: string;
  title: string;
  location: string;
  dateLabel: string;
  registrationStatus: EventRegistrationStatus;
  athleteCount: number;
  pendingCount: number;
};

export type AdminDashboardStats = {
  athleteCount: number;
  parentCount: number;
  athleteAccountCount: number;
  guestSessionCount: number;
  guestLoginTotal: number;
  guestLoginsToday: number;
  upcomingEventCount: number;
  pendingRegistrationCount: number;
  upcomingEvents: AdminDashboardEvent[];
};

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function buildEventSummaries(events: Event[], registrations: Awaited<ReturnType<typeof listAllRegistrations>>) {
  const today = startOfToday();

  const upcoming = events
    .filter((event) => {
      const eventDate = new Date(event.event_date);
      eventDate.setHours(0, 0, 0, 0);
      return eventDate >= today && getEventRegistrationStatus(event) !== "finished";
    })
    .slice(0, 5);

  return upcoming.map((event) => {
    const eventRegistrations = registrations.filter((item) => item.event_id === event.id);
    const pendingCount = eventRegistrations.filter(
      (item) => normalizeRegistrationStatus(item.status) === "pending"
    ).length;
    const athleteCount = eventRegistrations.filter(
      (item) => normalizeRegistrationStatus(item.status) === "approved"
    ).length;

    return {
      id: event.id,
      title: event.title,
      location: event.location,
      dateLabel: formatEventDate(event.event_date),
      registrationStatus: getEventRegistrationStatus(event),
      athleteCount,
      pendingCount,
    };
  });
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const db = getDb();
  const today = startOfToday();

  const [childrenSnapshot, usersSnapshot, events, registrations, guestStatsDoc] =
    await Promise.all([
      getDocs(collection(db, "children")),
      getDocs(collection(db, "users")),
      getEvents(),
      listAllRegistrations(),
      fetchGuestLoginStatsDoc(),
    ]);

  let parentCount = 0;
  let athleteAccountCount = 0;
  let guestSessionCount = 0;
  let guestLoginTotalFromUsers = 0;
  let guestLoginsTodayFromUsers = 0;
  const todayKey = new Date().toISOString().slice(0, 10);

  for (const item of usersSnapshot.docs) {
    const data = item.data();
    const rola = data.rola as string | undefined;

    if (rola === "rodzic") {
      parentCount += 1;
    } else if (rola === "zawodnik") {
      athleteAccountCount += 1;
    } else if (rola === "gosc") {
      guestSessionCount += 1;
      guestLoginTotalFromUsers += Number(data.loginCount || 1);

      const lastLoginAt =
        data.lastLoginAt instanceof Date
          ? data.lastLoginAt.toISOString().slice(0, 10)
          : typeof data.lastLoginAt?.toDate === "function"
            ? data.lastLoginAt.toDate().toISOString().slice(0, 10)
            : null;

      if (lastLoginAt === todayKey) {
        guestLoginsTodayFromUsers += 1;
      }
    }
  }

  const guestLoginTotal = guestStatsDoc?.total ?? guestLoginTotalFromUsers;
  const guestLoginsToday =
    guestStatsDoc?.todayDate === todayKey
      ? (guestStatsDoc.today ?? 0)
      : guestLoginsTodayFromUsers;

  const upcomingEventCount = events.filter((event) => {
    const eventDate = new Date(event.event_date);
    eventDate.setHours(0, 0, 0, 0);
    return eventDate >= today && getEventRegistrationStatus(event) !== "finished";
  }).length;

  const pendingRegistrationCount = registrations.filter(
    (item) => normalizeRegistrationStatus(item.status) === "pending"
  ).length;

  return {
    athleteCount: childrenSnapshot.size,
    parentCount,
    athleteAccountCount,
    guestSessionCount,
    guestLoginTotal,
    guestLoginsToday,
    upcomingEventCount,
    pendingRegistrationCount,
    upcomingEvents: buildEventSummaries(events, registrations),
  };
}
