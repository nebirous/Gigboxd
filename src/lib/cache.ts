/**
 * Lazy-Loading Cache Orchestrator
 *
 * Implements the data flow from data_architecture.md:
 * Phase 1: Check local Supabase DB
 * Phase 2: If stale/missing → fetch from third-party API
 * Phase 3: Normalize, save to DB, and return
 *
 * This ensures we only hit rate-limited APIs for NEW searches.
 *
 * Reads use the visitor's session; catalogue writes need the server's secret
 * key. Without it, searches only return what is already in the database.
 */

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { searchArtist as spotifySearchArtist, getArtistById } from "./api/spotify";
import { searchEvents as tmSearchEvents } from "./api/ticketmaster";
import { searchSetlists as sfSearchSetlists } from "./api/setlist-fm";

const STALE_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function isStale(lastUpdated: string | null): boolean {
  if (!lastUpdated) return true;
  return Date.now() - new Date(lastUpdated).getTime() > STALE_THRESHOLD_MS;
}

// ─── Venues ────────────────────────────────────────────────────────

interface FetchedVenue {
  name: string;
  city: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  ticketmaster_id?: string;
}

/** Matches a venue the same way the database's unique index does: ignoring case. */
async function findOrCreateVenue(
  writer: NonNullable<ReturnType<typeof createAdminClient>>,
  venue: FetchedVenue,
): Promise<string | null> {
  const exact = (value: string) => value.trim().replace(/[\\%_]/g, "\\$&");
  const find = () =>
    writer
      .from("venues")
      .select("id")
      .ilike("name", exact(venue.name))
      .ilike("city", exact(venue.city))
      .ilike("country", exact(venue.country))
      .limit(1);

  const { data: existing } = await find();
  if (existing?.[0]) return existing[0].id;

  const { data: inserted } = await writer.from("venues").insert(venue).select("id").single();
  if (inserted) return inserted.id;

  // Another request may have inserted it in the meantime.
  const { data: raced } = await find();
  return raced?.[0]?.id ?? null;
}

// ─── Artist Cache ──────────────────────────────────────────────────

export async function getCachedArtist(spotifyId: string) {
  const supabase = await createClient();

  // Phase 1: Check local DB
  const { data: artist } = await supabase
    .from("artists")
    .select("*")
    .eq("spotify_id", spotifyId)
    .single();

  if (artist && !isStale(artist.last_updated)) {
    return artist; // Fresh cache hit
  }

  const writer = createAdminClient();
  if (!writer) return artist;

  // Phase 2: Fetch from Spotify
  const spotifyData = await getArtistById(spotifyId);
  if (!spotifyData) return artist; // Return stale data rather than nothing

  // Phase 3: Upsert to DB and return
  const { data: upserted } = await writer
    .from("artists")
    .upsert(
      {
        spotify_id: spotifyData.spotify_id,
        name: spotifyData.name,
        image_url: spotifyData.image_url,
        genres: spotifyData.genres,
        last_updated: new Date().toISOString(),
      },
      { onConflict: "spotify_id" }
    )
    .select()
    .single();

  return upserted || artist;
}

/**
 * Search artists — checks DB first, then falls back to Spotify API.
 */
export async function searchArtists(query: string) {
  const supabase = await createClient();

  // Phase 1: Check local DB for matching artists
  const { data: localArtists } = await supabase
    .from("artists")
    .select("*")
    .ilike("name", `%${query}%`)
    .limit(10);

  if (localArtists && localArtists.length >= 3) {
    return localArtists; // Enough local results
  }

  const writer = createAdminClient();
  if (!writer) return localArtists || [];

  // Phase 2: Fetch from Spotify
  const spotifyResults = await spotifySearchArtist(query);

  if (spotifyResults.length === 0) {
    return localArtists || [];
  }

  // Phase 3: Upsert all results to DB
  const upsertData = spotifyResults.map((a) => ({
    spotify_id: a.spotify_id,
    name: a.name,
    image_url: a.image_url,
    genres: a.genres,
    last_updated: new Date().toISOString(),
  }));

  const { data: upserted } = await writer
    .from("artists")
    .upsert(upsertData, { onConflict: "spotify_id" })
    .select();

  return upserted || localArtists || [];
}

// ─── Event Cache (Future — Ticketmaster) ───────────────────────────

export async function searchFutureEvents(query: string) {
  const supabase = await createClient();

  // Phase 1: Check local DB
  const { data: localEvents } = await supabase
    .from("events")
    .select("*, venues(*)")
    .gte("date", new Date().toISOString().split("T")[0])
    .ilike("title", `%${query}%`)
    .order("date", { ascending: true })
    .limit(10);

  if (localEvents && localEvents.length >= 3) {
    return localEvents;
  }

  const writer = createAdminClient();
  if (!writer) return localEvents || [];

  // Phase 2: Fetch from Ticketmaster
  const { events: tmEvents } = await tmSearchEvents(query);

  if (tmEvents.length === 0) {
    return localEvents || [];
  }

  // Phase 3: Upsert venues and events
  const results = [];

  for (const tmEvent of tmEvents) {
    let venueId: string | null = null;

    if (tmEvent.venue) {
      venueId = await findOrCreateVenue(writer, tmEvent.venue);
    }

    const { data: event } = await writer
      .from("events")
      .upsert(
        {
          title: tmEvent.title,
          date: tmEvent.date,
          venue_id: venueId,
          ticketmaster_id: tmEvent.ticketmaster_id,
          image_url: tmEvent.image_url,
          is_festival: tmEvent.is_festival,
          last_updated: new Date().toISOString(),
        },
        { onConflict: "ticketmaster_id" }
      )
      .select("*, venues(*)")
      .single();

    if (event) results.push(event);
  }

  return results.length > 0 ? results : localEvents || [];
}

// ─── Event Cache (Past — Setlist.fm) ───────────────────────────────

export async function searchPastEvents(artistName: string) {
  const supabase = await createClient();

  // Phase 1: Check local DB for past events
  const { data: localEvents } = await supabase
    .from("events")
    .select("*, venues(*)")
    .lt("date", new Date().toISOString().split("T")[0])
    .ilike("title", `%${artistName}%`)
    .order("date", { ascending: false })
    .limit(10);

  if (localEvents && localEvents.length >= 3) {
    return localEvents;
  }

  const writer = createAdminClient();
  if (!writer) return localEvents || [];

  // Phase 2: Fetch from Setlist.fm
  const { setlists } = await sfSearchSetlists(artistName);

  if (setlists.length === 0) {
    return localEvents || [];
  }

  // Phase 3: Upsert venues and events
  const results = [];

  for (const setlist of setlists) {
    let venueId: string | null = null;

    if (setlist.venue) {
      venueId = await findOrCreateVenue(writer, setlist.venue);
    }

    const { data: event } = await writer
      .from("events")
      .upsert(
        {
          title: setlist.title,
          date: setlist.date,
          venue_id: venueId,
          setlist_fm_id: setlist.setlist_fm_id,
          is_festival: false,
          last_updated: new Date().toISOString(),
        },
        { onConflict: "setlist_fm_id" }
      )
      .select("*, venues(*)")
      .single();

    if (event) results.push(event);
  }

  return results.length > 0 ? results : localEvents || [];
}
