import type { PosterChoice } from "./entry-media";

/** Turns a person's entries into the timeline and the figures shown with it. */

export interface DiaryEntry {
  id: string;
  status: "Attended" | "Going";
  rating: number | null;
  review_text: string | null;
  events: {
    id: string;
    title: string;
    date: string;
    end_date?: string | null;
    image_url: string | null;
    is_festival: boolean | null;
    custom?: PosterChoice;
    venues: { id: string; name: string; city: string } | null;
    event_artists: { is_headliner: boolean | null; artists: { id: string; name: string } | null }[];
  } | null;
}

export type Night = DiaryEntry & { events: NonNullable<DiaryEntry["events"]> };

export interface DiaryFilter {
  year?: string;
  q?: string;
  type?: string;
  reviewed?: string;
}

export interface Count {
  name: string;
  count: number;
}

const fold = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export const artistNames = (night: Night) =>
  [...night.events.event_artists]
    .sort((a, b) => Number(b.is_headliner) - Number(a.is_headliner))
    .flatMap((link) => (link.artists ? [link.artists.name] : []));

/** Most repeated first; names break ties so the order is stable. */
function ranking(items: { key: string; name: string }[]): Count[] {
  const counts = new Map<string, Count>();
  for (const { key, name } of items) {
    const found = counts.get(key) ?? { name, count: 0 };
    found.count++;
    counts.set(key, found);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function buildDiary(entries: DiaryEntry[], today: string, filter: DiaryFilter = {}) {
  const nights = entries.filter((entry): entry is Night => entry.events !== null);
  const attended = nights.filter((n) => n.status === "Attended").sort((a, b) => b.events.date.localeCompare(a.events.date));
  const plans = nights.filter((n) => n.status === "Going").sort((a, b) => a.events.date.localeCompare(b.events.date));

  const years = [...new Set(attended.map((n) => n.events.date.slice(0, 4)))];
  const wanted = fold(filter.q ?? "");

  const shown = attended.filter((night) => {
    const { events } = night;
    if (filter.year && !events.date.startsWith(filter.year)) return false;
    if (filter.type === "gig" && events.is_festival) return false;
    if (filter.type === "festival" && !events.is_festival) return false;
    if (filter.reviewed === "true" && !night.review_text) return false;
    if (filter.reviewed === "false" && night.review_text) return false;
    if (!wanted) return true;
    return [events.title, events.venues?.name, events.venues?.city, ...artistNames(night)].some(
      (text) => text && fold(text).includes(wanted)
    );
  });

  const groups: { year: string; nights: Night[] }[] = [];
  for (const night of shown) {
    const year = night.events.date.slice(0, 4);
    if (groups.at(-1)?.year !== year) groups.push({ year, nights: [] });
    groups.at(-1)!.nights.push(night);
  }

  const venues = shown.flatMap((n) => (n.events.venues ? [n.events.venues] : []));

  return {
    years,
    groups,
    total: shown.length,
    stats: {
      // A festival's line-up says nothing about who this person watched.
      artists: ranking(
        shown
          .filter((n) => !n.events.is_festival)
          .flatMap((n) => n.events.event_artists.flatMap((l) => (l.artists ? [{ key: l.artists.id, name: l.artists.name }] : [])))
      ),
      venues: ranking(venues.map((v) => ({ key: v.id, name: v.name }))),
      cities: ranking(venues.map((v) => ({ key: fold(v.city), name: v.city }))),
    },
    upcoming: plans.filter((n) => (n.events.end_date ?? n.events.date) >= today),
    toConfirm: plans.filter((n) => (n.events.end_date ?? n.events.date) < today),
  };
}
