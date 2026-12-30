/** The rules both ways of saving a concert share. */

export type LogStatus = "Attended" | "Going";

export type LogError =
  | "session"
  | "missing"
  | "status"
  | "rating"
  | "futureAttended"
  | "pastGoing"
  | "duplicate"
  | "halfStar"
  | "generic";

export const isRating = (value: number) => value >= 0.5 && value <= 5 && Number.isInteger(value * 2);

/** Both choices are valid throughout a festival, including the last day. */
export const statusesFor = (date: string, today: string, endDate?: string | null): LogStatus[] =>
  (endDate ?? date) < today ? ["Attended"] : date > today ? ["Going"] : ["Attended", "Going"];

export interface RatingArtist {
  id: string;
  name: string;
}

/** Before creation, a name is the only artist identifier the manual form has. */
export function manualLineup(bands: { name: string; isHeadliner: boolean }[]) {
  const lineup = new Map<string, RatingArtist & { isHeadliner: boolean }>();
  for (const band of bands) {
    const name = band.name.trim();
    if (!name) continue;
    const id = name.toLowerCase();
    const existing = lineup.get(id);
    if (existing) existing.isHeadliner ||= Boolean(band.isHeadliner);
    else lineup.set(id, { id, name, isHeadliner: Boolean(band.isHeadliner) });
  }
  return [...lineup.values()];
}

interface Entry {
  status: LogStatus;
  rating: number | null;
  review: string | null;
  artistRatings: Record<string, number> | null;
}

export function parseEntry(
  formData: FormData,
  date: string,
  today: string,
  artistIds: string[] = [],
  endDate?: string | null,
): { error: LogError } | Entry {
  const status = String(formData.get("status") || "Attended");
  if (status !== "Attended" && status !== "Going") return { error: "status" };
  if (!statusesFor(date, today, endDate).includes(status)) {
    return { error: status === "Attended" ? "futureAttended" : "pastGoing" };
  }

  const raw = String(formData.get("rating") || "");
  const rating = status === "Going" || !raw ? null : Number(raw);
  if (rating !== null && !isRating(rating)) return { error: "rating" };

  let artistRatings: Entry["artistRatings"] = null;
  if (status === "Attended" && formData.has("artistRatings")) {
    try {
      const values = JSON.parse(String(formData.get("artistRatings")));
      if (!values || typeof values !== "object" || Array.isArray(values)) return { error: "rating" };
      const lineup = new Set(artistIds);
      for (const [id, value] of Object.entries(values)) {
        if (lineup.size < 2 || !lineup.has(id) || typeof value !== "number" || !isRating(value)) return { error: "rating" };
      }
      artistRatings = values;
    } catch {
      return { error: "rating" };
    }
  }

  return { status, rating, artistRatings, review: String(formData.get("reviewText") || "").trim() || null };
}

/** Database refusals the visitor can understand. */
export function databaseError(error: { code?: string; message?: string }): LogError {
  if (error.code === "23505") return "duplicate";
  // Half a star needs migrations/20261230_half_star_ratings.sql.
  if (error.code === "23514" && error.message?.includes("rating_check")) return "halfStar";
  return "generic";
}
