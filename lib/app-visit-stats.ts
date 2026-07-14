import {
  buildDailyVisitHistory,
  todayDateKey,
  type DailyVisitEntry,
} from "./daily-visits-utils";
import { resolveSupabaseUrl } from "./supabase";

type AppDailyVisitRow = {
  visit_date: string;
  visit_count: number;
};

function getServiceRoleKey() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY_MISSING");
  }

  return key;
}

function getSupabaseRestBase() {
  return resolveSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
}

function supabaseHeaders(key: string) {
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
}

export async function recordAppVisit(visitDate = todayDateKey()) {
  const url = getSupabaseRestBase();
  const key = getServiceRoleKey();

  const response = await fetch(`${url}/rest/v1/rpc/increment_app_daily_visit`, {
    method: "POST",
    headers: supabaseHeaders(key),
    body: JSON.stringify({ p_visit_date: visitDate }),
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `Supabase RPC failed (${response.status})`);
  }
}

export async function getAppVisitStats(days = 7): Promise<{
  dailyVisitsToday: number;
  dailyVisitHistory: DailyVisitEntry[];
}> {
  const url = getSupabaseRestBase();
  const key = getServiceRoleKey();
  const today = todayDateKey();
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  const startKey = todayDateKey(start);

  const response = await fetch(
    `${url}/rest/v1/app_daily_visits?select=visit_date,visit_count&visit_date=gte.${startKey}&order=visit_date.desc`,
    {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const body = await response.text();

    if (body.includes("app_daily_visits") && body.includes("does not exist")) {
      return {
        dailyVisitsToday: 0,
        dailyVisitHistory: buildDailyVisitHistory({}, days),
      };
    }

    throw new Error(body || `Supabase select failed (${response.status})`);
  }

  const rows = (await response.json()) as AppDailyVisitRow[];
  const dailyCounts = Object.fromEntries(
    rows.map((row) => [row.visit_date.slice(0, 10), row.visit_count])
  );

  return {
    dailyVisitsToday: dailyCounts[today] ?? 0,
    dailyVisitHistory: buildDailyVisitHistory(dailyCounts, days),
  };
}

export type { DailyVisitEntry };
