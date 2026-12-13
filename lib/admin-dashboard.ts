import { initializeApp, getApps } from "firebase/app";
import { collection, getDocs, getFirestore } from "firebase/firestore";

import {
  formatEventDate,
  getEventRegistrationStatus,
  isEventStillListed,
  type EventRegistrationStatus,
} from "./event-utils";
import type { Event } from "./events";
import { getEvents } from "./events-server";
import { getAppVisitStats } from "./app-visit-stats";
import {
  formatMembershipAmount,
  hasPendingParentPaymentReport,
  membershipDefaultPeriodMonth,
} from "./membership-fee-types";
import { membershipPaymentMethodLabel } from "./membership-payment-config";
import { listUnpaidMembershipFees } from "./membership-fees-db";
import { listAllRegistrations } from "./registrations-db";
import { isOnStartList } from "./registration-types";
import type { DailyVisitEntry } from "./daily-visits-utils";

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
  dailyVisitsToday: number;
  dailyVisitHistory: DailyVisitEntry[];
  upcomingEventCount: number;
  pendingRegistrationCount: number;
  reportedFeeCount: number;
  reportedFees: {
    id: string;
    name: string;
    amountLabel: string;
    methodLabel: string;
  }[];
  upcomingEvents: AdminDashboardEvent[];
};

function buildEventSummaries(events: Event[], registrations: Awaited<ReturnType<typeof listAllRegistrations>>) {
  const upcoming = events
    .filter((event) => isEventStillListed(event))
    .sort((a, b) => a.event_date.localeCompare(b.event_date))
    .slice(0, 5);

  return upcoming.map((event) => {
    const eventRegistrations = registrations.filter((item) => item.event_id === event.id);
    const athleteCount = eventRegistrations.filter((item) =>
      isOnStartList(item.status)
    ).length;

    return {
      id: event.id,
      title: event.title,
      location: event.location,
      dateLabel: formatEventDate(event.event_date),
      registrationStatus: getEventRegistrationStatus(event),
      athleteCount,
      pendingCount: 0,
    };
  });
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const db = getDb();

  const [childrenSnapshot, usersSnapshot, events, registrations, visitStats, unpaidFees] =
    await Promise.all([
      getDocs(collection(db, "children")),
      getDocs(collection(db, "users")),
      getEvents(),
      listAllRegistrations(),
      getAppVisitStats(),
      listUnpaidMembershipFees(),
    ]);

  let parentCount = 0;
  let athleteAccountCount = 0;

  for (const item of usersSnapshot.docs) {
    const rola = item.data().rola as string | undefined;

    if (rola === "rodzic") {
      parentCount += 1;
    } else if (rola === "zawodnik") {
      athleteAccountCount += 1;
    }
  }

  const { dailyVisitsToday, dailyVisitHistory } = visitStats;

  const upcomingEventCount = events.filter((event) => isEventStillListed(event)).length;

  const periodMonth = membershipDefaultPeriodMonth();
  const reportedFees = unpaidFees
    .filter((fee) => fee.period_month === periodMonth && hasPendingParentPaymentReport(fee))
    .map((fee) => ({
      id: fee.id,
      name: `${fee.child_name} ${fee.child_surname}`.trim(),
      amountLabel: formatMembershipAmount(fee.amount_grosze),
      methodLabel: membershipPaymentMethodLabel(fee.parent_reported_method),
    }));
  const reportedFeeCount = reportedFees.length;
  const pendingRegistrationCount = 0;

  return {
    athleteCount: childrenSnapshot.size,
    parentCount,
    athleteAccountCount,
    dailyVisitsToday,
    dailyVisitHistory,
    upcomingEventCount,
    pendingRegistrationCount,
    reportedFeeCount,
    reportedFees,
    upcomingEvents: buildEventSummaries(events, registrations),
  };
}
