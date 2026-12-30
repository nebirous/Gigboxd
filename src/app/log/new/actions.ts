"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { today } from "@/lib/format";
import { databaseError, parseEntry } from "@/lib/log-entry";

export async function createLogEntry(formData: FormData) {
  const supabase = await createClient();

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    redirect("/login");
  }

  const eventId = String(formData.get("eventId") || "");
  if (!eventId) redirect("/discover");

  const { data: event, error: readError } = await supabase.from("events")
    .select("date, end_date, event_artists ( artist_id )").eq("id", eventId).maybeSingle();
  if (readError) throw new Error("Could not load the event and its line-up.");
  if (!event) redirect("/discover");

  const artistIds = event.event_artists.map((link) => link.artist_id);
  const entry = parseEntry(formData, event.date, today(), artistIds, event.end_date);
  if ("error" in entry) redirect(`/log/new?eventId=${eventId}&error=${entry.error}`);

  const { error } = await supabase.rpc("save_log_entry", {
    p_event_id: eventId,
    p_status: entry.status,
    p_rating: entry.rating,
    p_review: entry.review,
    p_artist_ratings: entry.artistRatings,
  });

  if (error) {
    console.error("Failed to save log entry:", error);
    redirect(`/log/new?eventId=${eventId}&error=${databaseError(error)}`);
  }

  revalidatePath("/profile");
  revalidatePath(`/profile/[username]`, "page");
  revalidatePath(`/event/${eventId}`);

  redirect(`/event/${eventId}`);
}
