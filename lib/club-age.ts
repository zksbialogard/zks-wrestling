export const CLUB_FOUNDED_YEAR = 2020;

export function clubYearsSinceFounding(year: number): number {
  return Math.max(0, year - CLUB_FOUNDED_YEAR);
}
