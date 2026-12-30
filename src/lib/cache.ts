/**
 * Lazy-Loading Cache Orchestrator
 *
 * Implements the data flow from data_architecture.md:
 * Phase 1: Check local Supabase DB
 * Phase 2: If stale/missing → fetch from MusicBrainz
 * Phase 3: Normalize, save to DB, and return
 *
 * This ensures we only hit the rate-limited API for NEW searches.
 *
 * Reads use the visitor's session; catalogue writes need the server's secret
 * key. Without it, searches only return what is already in the database.
 */

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { searchArtist as musicBrainzSearch } from "./api/musicbrainz";
import { containsFolded } from "./fold";

/**
 * Search artists — checks DB first, then falls back to MusicBrainz.
 */
export async function searchArtists(query: string) {
  const supabase = await createClient();

  // Phase 1: Check local DB for matching artists
  const { data } = await supabase
    .from("artists")
    .select("*")
    .like("search_name", containsFolded(query))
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
