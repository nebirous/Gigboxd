import type { SupabaseClient } from "@supabase/supabase-js";
import { containsFolded, fold } from "@/lib/fold";
import type { EventSummary } from "@/lib/types";

const COLUMNS =
  "id, title, date, end_date, is_festival, image_url, venues ( id, name, city, country ), event_artists ( is_headliner, artists ( id, name ) )";
const LIMIT = 200;

/** Concerts may have no line-up yet, and then the title is all there is to go by. */
function isNamedAfter(event: EventSummary, artist: string) {
  if (event.event_artists?.length) return false; // It has a line-up, and this artist is not in it.
  const title = fold(event.title);
  const name = fold(artist);
  const start = title.indexOf(name);
  const isLetter = (character: string | undefined) => Boolean(character && /[\p{L}\p{N}]/u.test(character));
  return start >= 0 && !isLetter(title[start - 1]) && !isLetter(title[start + name.length]);
}

/** Every night this artist played or will play, whatever it was called. */
export async function artistConcerts(supabase: SupabaseClient, artist: { id: string; name: string }, today: string) {
  const [linked, titled] = await Promise.all([
    // The second mention only filters, so the first still brings the whole line-up.
    supabase.from("events").select(`${COLUMNS}, played:event_artists!inner ( artist_id )`)
      .eq("played.artist_id", artist.id).order("date", { ascending: false }).limit(LIMIT),
    supabase.from("events").select(COLUMNS)
      .like("search_title", containsFolded(artist.name)).order("date", { ascending: false }).limit(LIMIT),
  ]);
  if (linked.error ?? titled.error) throw linked.error ?? titled.error;

  const own = (linked.data ?? []) as unknown as EventSummary[];
  const dates = new Set(own.map((event) => event.date));
  // The same night may be written down twice: the one with a line-up stays.
  const named = ((titled.data ?? []) as unknown as EventSummary[])
    .filter((event) => !dates.has(event.date) && isNamedAfter(event, artist.name));

  const all = [...own, ...named].sort((a, b) => b.date.localeCompare(a.date));
  const isOver = (event: EventSummary) => (event.end_date ?? event.date) < today;
  return { upcoming: all.filter((event) => !isOver(event)).reverse(), past: all.filter(isOver) };
}
