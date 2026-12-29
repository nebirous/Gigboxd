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

/** A past night was attended, a future one is a plan; today can be either. */
export const statusesFor = (date: string, today: string): LogStatus[] =>
  date < today ? ["Attended"] : date > today ? ["Going"] : ["Attended", "Going"];

export function parseEntry(
  formData: FormData,
  date: string,
  today: string,
): { error: LogError } | { status: LogStatus; rating: number | null; review: string | null } {
  const status = String(formData.get("status") || "Attended");
  if (status !== "Attended" && status !== "Going") return { error: "status" };
  if (!statusesFor(date, today).includes(status)) {
    return { error: status === "Attended" ? "futureAttended" : "pastGoing" };
  }

  const raw = String(formData.get("rating") || "");
  const rating = status === "Going" || !raw ? null : Number(raw);
  if (rating !== null && !isRating(rating)) return { error: "rating" };

  return { status, rating, review: String(formData.get("reviewText") || "").trim() || null };
}

/** Database refusals the visitor can understand. */
export function databaseError(error: { code?: string; message?: string }): LogError {
  if (error.code === "23505") return "duplicate";
  // Half a star needs migrations/20261230_half_star_ratings.sql.
  if (error.code === "23514" && error.message?.includes("rating_check")) return "halfStar";
  return "generic";
}
