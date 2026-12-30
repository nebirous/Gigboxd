/** Dates are typed and shown as day/month/year, and stored as YYYY-MM-DD. */

/** Adds the slashes while typing: "2607" becomes "26/07". Also accepts "6/7/2016". */
export function maskDate(text: string) {
  const [day = "", month, ...rest] = text.replace(/[^\d/.-]/g, "").split(/[/.-]/);
  if (month === undefined) {
    const digits = day.slice(0, 8);
    return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
  }
  if (rest.length === 0 && month.length > 2) return `${day.slice(0, 2)}/${month.slice(0, 2)}/${month.slice(2, 6)}`;
  return [day.slice(0, 2), month.slice(0, 2), ...rest.slice(0, 1).map((year) => year.slice(0, 4))].join("/");
}

/** The stored form of a complete, real date; an empty string otherwise. */
export function parseDate(text: string) {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (!match) return "";
  const [day, month, year] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const real = year >= 1900 && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real ? date.toISOString().slice(0, 10) : "";
}

export const toDateText = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "");
