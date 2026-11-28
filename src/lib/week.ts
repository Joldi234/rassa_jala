/** Fechas y semanas ISO en la zona horaria de México, sin depender del huso del servidor. */

const MEXICO_TIME_ZONE = "America/Mexico_City";
const DAY_IN_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isoDateInMexico(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: MEXICO_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  const year = part("year");
  const month = part("month");
  const day = part("day");
  if (!year || !month || !day) {
    throw new Error("No se pudo resolver la fecha local de México.");
  }
  return `${year}-${month}-${day}`;
}

/** Semana ISO y su año; enero puede pertenecer a la última semana del año anterior. */
export function isoWeekAndYear(isoDate: string): { week: number; year: number } {
  if (!ISO_DATE.test(isoDate)) throw new Error("Fecha inválida.");
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error("Fecha inválida.");
  }
  const weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const isoYear = date.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(
    ((date.getTime() - yearStart.getTime()) / DAY_IN_MS + 1) / 7,
  );
  return { week, year: isoYear };
}

/** Lunes y domingo de la semana en curso, en fecha de México. */
export function currentWeekRange(now: Date = new Date()) {
  const today = isoDateInMexico(now);
  const [year, month, day] = today.split("-").map(Number);
  const todayUtc = Date.UTC(year, month - 1, day);
  const weekday = new Date(todayUtc).getUTCDay();
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  const monday = new Date(todayUtc + mondayOffset * DAY_IN_MS);
  const sunday = new Date(todayUtc + (mondayOffset + 6) * DAY_IN_MS);
  return {
    start: monday.toISOString().slice(0, 10),
    end: sunday.toISOString().slice(0, 10),
  };
}

/** Lunes y domingo de una semana ISO; devuelve null si la semana no existe en ese año. */
export function isoWeekRange(
  year: number,
  week: number,
): { start: string; end: string } | null {
  if (
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100 ||
    !Number.isInteger(week) ||
    week < 1 ||
    week > 53
  ) {
    return null;
  }
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const isoDay = jan4.getUTCDay() || 7;
  const monday = new Date(jan4.getTime() + (1 - isoDay + (week - 1) * 7) * DAY_IN_MS);
  const start = monday.toISOString().slice(0, 10);
  const check = isoWeekAndYear(start);
  if (check.year !== year || check.week !== week) return null;
  const end = new Date(monday.getTime() + 6 * DAY_IN_MS)
    .toISOString()
    .slice(0, 10);
  return { start, end };
}

/** Siempre el lunes siguiente; si hoy es lunes, el de la semana entrante. */
export function nextMonday(now: Date = new Date()) {
  const today = isoDateInMexico(now);
  const [year, month, day] = today.split("-").map(Number);
  const todayUtc = Date.UTC(year, month - 1, day);
  const weekday = new Date(todayUtc).getUTCDay();
  const offset = (8 - weekday) % 7 || 7;
  const date = new Date(todayUtc + offset * DAY_IN_MS)
    .toISOString()
    .slice(0, 10);
  return { date, ...isoWeekAndYear(date) };
}

export function isMondayInMexico(now: Date = new Date()): boolean {
  const [year, month, day] = isoDateInMexico(now).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() === 1;
}

/** Fecha legible en es-MX; si el valor no es una fecha ISO, se devuelve tal cual. */
export function formatMexicanDate(isoDate: string): string {
  if (!ISO_DATE.test(isoDate)) return isoDate;
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "long",
    timeZone: MEXICO_TIME_ZONE,
  }).format(new Date(`${isoDate}T12:00:00Z`));
}
