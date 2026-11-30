/** Calendar helpers. Stored dates are YYYY-MM-DD. Display copies never show that form. */

export function todayISO(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
}

export function addDays(now: Date, days: number): string {
  const base = parseISODate(todayISO(now));
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export function daysUntil(iso: string, now: Date): number {
  const target = parseISODate(iso).getTime();
  const today = parseISODate(todayISO(now)).getTime();
  return Math.round((target - today) / 86_400_000);
}

export function shiftDate(now: Date, days: number): Date {
  return parseISODate(addDays(now, days));
}
