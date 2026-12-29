"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

/** Removes the visitor's own entry, and the favourite that pointed at it. */
export async function deleteLogEntry(formData: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const eventId = String(formData.get("eventId") || "");
  if (!eventId) redirect("/discover");

  const userId = data.claims.sub;
  const remove = (table: "logs" | "best_gigs") =>
    supabase.from(table).delete().eq("user_id", userId).eq("event_id", eventId);

  // The diary entry goes first: if it cannot be removed, the favourite stays.
  const { error } = await remove("logs");
  if (error) {
    console.error("Failed to delete log entry:", error);
    redirect(`/event/${eventId}?error=delete`);
  }

  const { error: favouriteError } = await remove("best_gigs");
  if (favouriteError) console.error("Failed to remove the favourite:", favouriteError);

  revalidatePath("/profile");
  revalidatePath("/profile/[username]", "page");
  revalidatePath("/diary");
  revalidatePath(`/event/${eventId}`);
  redirect(`/event/${eventId}`);
}
