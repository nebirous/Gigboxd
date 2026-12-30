import { pixelArt } from "./poster-pixel";

/** What a typographic poster says when a concert has no picture of its own. */

export interface PosterEvent {
  title: string;
  date?: string;
  end_date?: string | null;
  image_url?: string | null;
  is_festival?: boolean | null;
  venues?: { name: string; city: string } | null;
  /** What the owner picked instead of the automatic poster. */
  custom?: { scene?: string | null; photoUrl?: string } | null;
  event_artists?: { is_headliner?: boolean | null; artists?: { name: string } | null }[];
}

const MAX_NAMES = 3;

/** "05/08", or "05–08/08" and "30/07–02/08" for a festival. */
function posterDate(date: string, endDate?: string | null) {
  const [year, month, day] = date.split("-");
  const [endYear, endMonth, endDay] = (endDate || date).split("-");
  const single = date === (endDate || date);
  return {
    year: endYear === year ? year : `${year}–${endYear}`,
    days: single ? `${day}/${month}` : month === endMonth && year === endYear ? `${day}–${endDay}/${month}` : `${day}/${month}–${endDay}/${endMonth}`,
  };
}

export function posterText(event: PosterEvent) {
  const links = (event.event_artists ?? []).flatMap((link) =>
    link.artists ? [{ name: link.artists.name, headliner: Boolean(link.is_headliner) }] : []
  );
  const headliners = links.filter((link) => link.headliner);
  const leads = headliners.length ? headliners : links;
  // A festival, or a long bill where nobody leads, is known by its own name.
  const named = !event.is_festival && leads.length > 0 && leads.length <= MAX_NAMES;
  const date = event.date ? posterDate(event.date, event.end_date) : null;

  const heading = named
    ? leads.map((link) => link.name)
    // The year is already printed next to the date.
    : [(date && event.title.replace(new RegExp(`\\s+${date.year}$`), "")) || event.title];
  const support = (named ? links.filter((link) => !leads.includes(link)) : [...headliners, ...links.filter((l) => !l.headliner)])
    .map((link) => link.name);

  return { heading, support, date, art: pixelArt(heading.join(), event.date ?? "", event.custom?.scene) };
}

const LINE = 0.88;

/** Rows a text takes at a given size, estimating the average letter of the pixel typeface. */
function rows(line: string, size: number) {
  const perRow = 84 / (size * 0.42);
  let count = 1;
  let used = 0;
  for (const word of line.split(/\s+/)) {
    const length = [...word].length;
    if (used && used + 1 + length > perRow) {
      count++;
      used = length;
    } else used += (used ? 1 : 0) + length;
  }
  return count;
}

/** Largest type that keeps the heading above the drawing, in percent of the poster's width. */
export function fitHeading(lines: string[]) {
  const longestWord = Math.max(...lines.flatMap((line) => line.split(/\s+/)).map((word) => [...word].length));
  let size = Math.max(6, Math.min(24, 84 / (longestWord * 0.45)));
  const height = () => lines.reduce((total, line) => total + rows(line, size) * size * LINE, 0) + (lines.length - 1) * size * 0.2;
  while (size > 6 && height() > 36) size -= 0.5;
  return { size: Math.round(size * 10) / 10, height: height() };
}
