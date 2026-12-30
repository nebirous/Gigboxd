"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { today } from "@/lib/format";
import { databaseError, manualLineup, parseEntry, type LogError } from "@/lib/log-entry";

export async function logGig(formData: FormData): Promise<{ error: LogError } | { eventId: string }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();

  if (!auth?.claims) return { error: "session" };

  const text = (name: string) => String(formData.get(name) || "").trim();
  const date = text("date");
  const venueName = text("venueName");
  const venueCity = text("venueCity");
  const venueCountry = text("venueCountry");

  let bands: ReturnType<typeof manualLineup>;
  try {
    bands = manualLineup(JSON.parse(text("bands") || "[]"));
  } catch {
    return { error: "missing" };
  }

  if (bands.length === 0 || !date || !venueName || !venueCity || !venueCountry) return { error: "missing" };

  const entry = parseEntry(formData, date, today(), bands.map((band) => band.id));
  if ("error" in entry) return entry;

  // Without a tour or festival name, the night is known by who headlined it.
  const headliners = bands.filter((band) => band.isHeadliner);
  const title = text("title") || (headliners.length ? headliners : bands.slice(0, 1)).map((b) => b.name).join(" + ");

  // One transaction in the database: venue, event, log and bands, or nothing.
  const ratings = new Map(Object.entries(entry.artistRatings ?? {}));
  const { data: eventId, error } = await supabase.rpc(ratings.size ? "log_gig_with_ratings" : "log_gig", {
    p_title: title,
    p_date: date,
    p_image_url: text("imageUrl") || null,
    p_venue_name: venueName,
    p_venue_city: venueCity,
    p_venue_country: venueCountry,
    p_status: entry.status,
    p_rating: entry.rating,
    p_review: entry.review,
    p_bands: bands.map(({ id, name, isHeadliner }) => ({
      name, isHeadliner, ...(ratings.has(id) && { rating: ratings.get(id) }),
    })),
  });

  if (error) {
    console.error("Action Error logGig:", error);
    return { error: databaseError(error) };
  }

  revalidatePath("/profile/[username]", "page");
  revalidatePath("/diary");
  return { eventId: eventId as string };
}
