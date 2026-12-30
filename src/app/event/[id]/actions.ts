"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PHOTO_BUCKET, photoPath } from "@/lib/entry-media";
import { SCENES } from "@/lib/poster-pixel";
import { createClient } from "@/utils/supabase/server";

function refreshEntry(eventId: string) {
  revalidatePath("/profile");
  revalidatePath("/profile/[username]", "page");
  revalidatePath("/profile/[username]/gigs", "page");
  revalidatePath("/diary");
  revalidatePath(`/event/${eventId}`);
}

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

  // The rows go away with the entry, but the files have to be named beforehand.
  const { data: photos } = await supabase.from("log_photos").select("id").eq("user_id", userId).eq("event_id", eventId);

  // The diary entry goes first: if it cannot be removed, the favourite stays.
  const { error } = await remove("logs");
  if (error) {
    console.error("Failed to delete log entry:", error);
    redirect(`/event/${eventId}?error=delete`);
  }

  const { error: favouriteError } = await remove("best_gigs");
  if (favouriteError) console.error("Failed to remove the favourite:", favouriteError);

  if (photos?.length) {
    const { error: filesError } = await supabase.storage.from(PHOTO_BUCKET)
      .remove(photos.map(({ id }) => photoPath(userId, eventId, id)));
    if (filesError) console.error("Failed to remove the photo files:", filesError);
  }

  refreshEntry(eventId);
  redirect(`/event/${eventId}`);
}

/** Null goes back to the automatic poster. */
export async function setPoster(eventId: string, choice: { scene: string | null; photoId: string | null } | null) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { ok: false };
  if (choice?.scene && !SCENES.some(({ name }) => name === choice.scene)) return { ok: false };

  const posters = supabase.from("log_posters");
  const { error } = choice
    ? await posters.upsert({ user_id: data.claims.sub, event_id: eventId, scene: choice.scene, photo_id: choice.photoId })
    : await posters.delete().eq("user_id", data.claims.sub).eq("event_id", eventId);
  if (error) {
    console.error("Failed to save the poster:", error);
    return { ok: false };
  }
  refreshEntry(eventId);
  return { ok: true };
}

export async function deletePhoto(eventId: string, photoId: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { ok: false };
  const userId = data.claims.sub;

  // The file first: without its row there would be no way to find it again.
  const { error: fileError } = await supabase.storage.from(PHOTO_BUCKET).remove([photoPath(userId, eventId, photoId)]);
  const { error } = fileError ? { error: fileError } : await supabase.from("log_photos").delete()
    .eq("user_id", userId).eq("event_id", eventId).eq("id", photoId);
  if (error) {
    console.error("Failed to delete the photo:", error);
    return { ok: false };
  }
  refreshEntry(eventId);
  return { ok: true };
}
