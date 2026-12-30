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
import { searchArtist as musicBrainzSearch } from "./api/musicbrainz";
import { searchEvents as tmSearchEvents } from "./api/ticketmaster";
import { searchSetlists as sfSearchSetlists } from "./api/setlist-fm";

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

/**
 * Search artists — checks DB first, then falls back to MusicBrainz.
 */
export async function searchArtists(query: string) {
  const supabase = await createClient();

  // Phase 1: Check local DB for matching artists
  const { data } = await supabase
    .from("artists")
    .select("*")
    .ilike("name", `%${query}%`)
    .limit(10);
  const local = data || [];

  if (local.length >= 3) return local; // Enough local results

  const writer = createAdminClient();
  if (!writer) return local;

  // Phase 2: Fetch from MusicBrainz
  const found = await musicBrainzSearch(query);
  if (found.length === 0) return local;

  // Phase 3: A band a user typed in gets its MBID instead of a duplicate row
  const { data: known } = await writer
    .from("artists")
    .select("mbid")
    .in("mbid", found.map((a) => a.mbid));
  const taken = new Set((known || []).map((a) => a.mbid));

  for (const row of local.filter((a) => !a.mbid)) {
    const match = found.find((a) => a.name.toLowerCase() === row.name.toLowerCase() && !taken.has(a.mbid));
    if (!match) continue;
    taken.add(match.mbid);
    await writer.from("artists").update({ mbid: match.mbid, disambiguation: match.disambiguation }).eq("id", row.id);
  }

  const { data: saved } = await writer
    .from("artists")
    .upsert(
      found.map((a) => ({ ...a, last_updated: new Date().toISOString() })),
      { onConflict: "mbid" }
    )
    .select();

  if (!saved) return local;

  const savedIds = new Set(saved.map((a) => a.id));
  return [...saved, ...local.filter((a) => !savedIds.has(a.id))].slice(0, 10);
}

// The line-up decides how a poster is drawn, so it must look the same everywhere.
const EVENT_COLUMNS = "*, venues(*), event_artists(is_headliner, artists(id, name))";

// ─── Event Cache (Future — Ticketmaster) ───────────────────────────

export async function searchFutureEvents(query: string) {
  const supabase = await createClient();

  // Phase 1: Check local DB
  const { data: localEvents } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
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
      .select(EVENT_COLUMNS)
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
    .select(EVENT_COLUMNS)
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
      .select(EVENT_COLUMNS)
      .single();

    if (event) results.push(event);
  }

  return results.length > 0 ? results : localEvents || [];
}
