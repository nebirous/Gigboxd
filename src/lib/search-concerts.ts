import type { SupabaseClient } from "@supabase/supabase-js";

export type When = "past" | "upcoming" | "all";

export interface ConcertFilters {
  query: string;
  when?: When;
  city?: string;
  year?: string;
  today?: string;
}

export interface Concert {
  id: string;
  title: string;
  date: string;
  end_date: string | null;
  is_festival: boolean | null;
  image_url: string | null;
  venues: { id: string; name: string; city: string; country: string } | null;
  event_artists: { is_headliner: boolean; artists: { id: string; name: string } | null }[];
}

const COLUMNS =
  "id, title, date, end_date, is_festival, image_url, venues ( id, name, city, country ), event_artists ( is_headliner, artists ( id, name ) )";
const CANDIDATES = 200;
const RESULTS = 20;

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");
const fold = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

/**
 * Finds concerts in our own catalogue by title, artist, venue or city.
 * A concert titled after its tour is still found by the band's name.
 */
export async function searchConcerts(supabase: SupabaseClient, filters: ConcertFilters): Promise<Concert[]> {
  const term = filters.query.trim();
  if (term.length < 2) return [];

  const { when = "all", city = "", year = "", today = new Date().toISOString().slice(0, 10) } = filters;
  const like = `%${escapeLike(term)}%`;

  const ids = async (table: string, column: string) => {
    const { data, error } = await supabase.from(table).select("id").ilike(column, like).limit(50);
    if (error) throw error;
    return (data ?? []).map((row) => row.id as string);
  };

  const [artistIds, venuesByName, venuesByCity] = await Promise.all([
    ids("artists", "name"),
    ids("venues", "name"),
    ids("venues", "city"),
  ]);

  let artistEventIds: string[] = [];
  if (artistIds.length > 0) {
    const { data, error } = await supabase
      .from("event_artists")
      .select("event_id")
      .in("artist_id", artistIds)
      .limit(CANDIDATES);
    if (error) throw error;
    artistEventIds = (data ?? []).map((row) => row.event_id as string);
  }

  const events = () => {
    let request = supabase.from("events").select(COLUMNS);
    if (when === "past") request = request.lte("date", today);
    if (when === "upcoming") request = request.gte("date", today);
    if (/^\d{4}$/.test(year)) request = request.gte("date", `${year}-01-01`).lte("date", `${year}-12-31`);
    return request.order("date", { ascending: when === "upcoming" }).limit(CANDIDATES);
  };

  const venueIds = [...new Set([...venuesByName, ...venuesByCity])];
  const requests = [events().ilike("title", like)];
  if (artistEventIds.length > 0) requests.push(events().in("id", artistEventIds));
  if (venueIds.length > 0) requests.push(events().in("venue_id", venueIds));

  const found = new Map<string, Concert>();
  for (const { data, error } of await Promise.all(requests)) {
    if (error) throw error;
    for (const row of (data ?? []) as unknown as Concert[]) found.set(row.id, row);
  }

  const wantedCity = fold(city);
  return [...found.values()]
    .filter((concert) => !wantedCity || fold(concert.venues?.city ?? "").includes(wantedCity))
    .sort((a, b) => (when === "upcoming" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)))
    .slice(0, RESULTS);
}
