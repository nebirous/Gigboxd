"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { today } from "@/lib/format";
import { databaseError, parseEntry, type LogError } from "@/lib/log-entry";

export async function logGig(formData: FormData): Promise<{ error: LogError } | { eventId: string }> {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) return { error: "session" };

  const text = (name: string) => String(formData.get(name) || "").trim();
  const date = text("date");
  const venueName = text("venueName");
  const venueCity = text("venueCity");
  const venueCountry = text("venueCountry");

  let bands: { name: string; isHeadliner: boolean }[] = [];
  try {
    bands = (JSON.parse(text("bands") || "[]") as typeof bands)
      .map((band) => ({ name: band.name.trim(), isHeadliner: Boolean(band.isHeadliner) }))
      .filter((band) => band.name);
  } catch {
    return { error: "missing" };
  }

  if (bands.length === 0 || !date || !venueName || !venueCity || !venueCountry) return { error: "missing" };

  const entry = parseEntry(formData, date, today());
  if ("error" in entry) return entry;

  // Without a tour or festival name, the night is known by who headlined it.
  const headliners = bands.filter((band) => band.isHeadliner);
  const title = text("title") || (headliners.length ? headliners : bands.slice(0, 1)).map((b) => b.name).join(" + ");

  // One transaction in the database: venue, event, log and bands, or nothing.
  const { data: eventId, error } = await supabase.rpc("log_gig", {
    p_title: title,
    p_date: date,
    p_image_url: text("imageUrl") || null,
    p_venue_name: venueName,
    p_venue_city: venueCity,
    p_venue_country: venueCountry,
    p_status: entry.status,
    p_rating: entry.rating,
    p_review: entry.review,
    p_bands: bands,
  });

  if (error) {
    console.error("Action Error logGig:", error);
    return { error: databaseError(error) };
  }

  revalidatePath("/profile/[username]", "page");
  revalidatePath("/diary");
  return { eventId: eventId as string };
}
