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

  const { data: event } = await supabase.from("events").select("date").eq("id", eventId).maybeSingle();
  if (!event) redirect("/discover");

  const entry = parseEntry(formData, event.date, today());
  if ("error" in entry) redirect(`/log/new?eventId=${eventId}&error=${entry.error}`);

  // Insert or update (upsert) the log entry
  const { error } = await supabase.from("logs").upsert(
    {
      user_id: data.claims.sub,
      event_id: eventId,
      status: entry.status,
      rating: entry.rating,
      review_text: entry.review,
    },
    { onConflict: "user_id,event_id" }
  );

  if (error) {
    console.error("Failed to save log entry:", error);
    redirect(`/log/new?eventId=${eventId}&error=${databaseError(error)}`);
  }

  revalidatePath("/profile");
  revalidatePath(`/profile/[username]`, "page");
  revalidatePath(`/event/${eventId}`);

  redirect(`/event/${eventId}`);
}
