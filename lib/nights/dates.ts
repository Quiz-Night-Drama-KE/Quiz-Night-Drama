const QUIZ_WEEKDAYS = [3, 5];

export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// fact: Servers run in UTC; the business runs in Nairobi.
export const BUSINESS_TIME_ZONE = "Africa/Nairobi";

export function todayInNairobi(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: BUSINESS_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function nextQuizDate(today: Date = new Date()): string {
  for (let offset = 0; offset < 7; offset++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    if (QUIZ_WEEKDAYS.includes(day.getDay())) {
      return toIsoDate(day);
    }
  }
  return toIsoDate(today);
}

export function formatLongDate(dateIso: string | null | undefined): string {
  if (!dateIso) return "No date set";
  // fact: Some engines put a comma after the weekday and some don't.
  const date = new Date(`${dateIso}T12:00:00`);
  const weekday = date.toLocaleDateString("en-GB", { weekday: "long" });
  return `${weekday} ${date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
}

export const formatDay = (dateIso: string): string =>
  new Date(`${dateIso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function dateForCopy(originalDate: string | null, today: Date = new Date()): string {
  const next = nextQuizDate(today);
  if (next !== originalDate) return next;
  const [year, month, day] = next.split("-").map(Number);
  return nextQuizDate(new Date(year, month - 1, day + 1));
}
