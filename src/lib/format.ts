import type { Locale } from "./i18n/config";

/** Today's calendar date in Spain, as YYYY-MM-DD. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());

/** Always day/month/year. Concert dates are calendar days: format in UTC so no timezone moves them. */
export function formatEventDate(date: string, locale: Locale, endDate?: string | null) {
  const formatter = new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
  const start = formatter.format(new Date(date));
  return endDate && endDate !== date ? `${start} – ${formatter.format(new Date(endDate))}` : start;
}
