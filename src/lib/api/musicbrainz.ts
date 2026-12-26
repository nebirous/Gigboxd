/**
 * MusicBrainz API Service: artist catalogue (core data is CC0, so it can be stored).
 * Genres, tags and ratings are non-commercial licensed and deliberately ignored.
 *
 * Rules of the web service: at most one request per second and a User-Agent that
 * identifies the app. It is free for non-commercial use only.
 * Docs: https://musicbrainz.org/doc/MusicBrainz_API
 */

const USER_AGENT = "Gigboxd/0.1 ( https://github.com/nebirous/Gigboxd )";
const MIN_INTERVAL_MS = 1100;
const MAX_WAIT_MS = 3000;
const MIN_SCORE = 70;

export interface MusicBrainzArtist {
  mbid: string;
  name: string;
  disambiguation: string | null;
}

interface RawArtist {
  id: string;
  name: string;
  score?: number;
  disambiguation?: string;
  country?: string;
}

// Per server instance. Several instances would need a shared limiter.
let nextSlot = 0;

export async function searchArtist(query: string): Promise<MusicBrainzArtist[]> {
  const wait = Math.max(0, nextSlot - Date.now());
  if (wait > MAX_WAIT_MS) return []; // Busy: local results are good enough
  nextSlot = Date.now() + wait + MIN_INTERVAL_MS;
  if (wait) await new Promise((resolve) => setTimeout(resolve, wait));

  try {
    // Escape Lucene syntax so names such as "AC/DC" or "!!!" are searched literally.
    const literal = query.trim().replace(/[+\-&|!(){}\[\]^"~*?:\\/]/g, "\\$&");
    const params = new URLSearchParams({ query: literal, fmt: "json", limit: "10" });
    const request = () =>
      fetch(`https://musicbrainz.org/ws/2/artist?${params}`, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 86400 },
      });

    let response = await request();
    if (response.status === 503) {
      // The service answers 503 when busy: try once more, keeping the rate limit.
      nextSlot = Math.max(nextSlot, Date.now() + 2 * MIN_INTERVAL_MS);
      await new Promise((resolve) => setTimeout(resolve, MIN_INTERVAL_MS));
      response = await request();
    }

    if (!response.ok) {
      console.error(`MusicBrainz search failed: ${response.status}`);
      return [];
    }

    const data: { artists?: RawArtist[] } = await response.json();

    return (data.artists || [])
      .filter((artist) => (artist.score ?? 0) >= MIN_SCORE)
      .map((artist) => ({
        mbid: artist.id,
        name: artist.name,
        disambiguation: [artist.country, artist.disambiguation].filter(Boolean).join(" · ") || null,
      }));
  } catch (error) {
    console.error("MusicBrainz search error:", error);
    return [];
  }
}
