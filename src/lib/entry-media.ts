import type { SupabaseClient } from "@supabase/supabase-js";

/** Photos and the poster picked for an entry. Both are private to whoever wrote it. */

export const PHOTO_BUCKET = "log-photos";
export const MAX_PHOTOS = 12;
const LINK_SECONDS = 60 * 60;

export const photoPath = (userId: string, eventId: string, photoId: string) => `${userId}/${eventId}/${photoId}.jpg`;

export interface PosterChoice {
  scene: string | null;
  photoId: string | null;
  photoUrl?: string;
}

export interface EntryPhoto {
  id: string;
  /** Missing when the file never finished uploading. */
  url?: string;
}

/** Temporary links, since the files are not public. */
async function sign(supabase: SupabaseClient, paths: string[]) {
  if (!paths.length) return new Map<string, string>();
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, LINK_SECONDS);
  if (error) console.error("Could not sign the photos:", error.message);
  return new Map((data ?? []).flatMap(({ path, signedUrl, error: missing }) => (path && !missing ? [[path, signedUrl] as const] : [])));
}

/** The owner's posters by event. A failure only means seeing the automatic ones. */
export async function loadPosters(supabase: SupabaseClient, userId: string, eventId?: string) {
  let request = supabase.from("log_posters").select("event_id, scene, photo_id").eq("user_id", userId);
  if (eventId) request = request.eq("event_id", eventId);
  const { data, error } = await request;
  if (error) console.error("Could not load the chosen posters:", error.message);

  const rows = (data ?? []) as { event_id: string; scene: string | null; photo_id: string | null }[];
  const path = (row: (typeof rows)[number]) => photoPath(userId, row.event_id, row.photo_id!);
  const urls = await sign(supabase, rows.filter((row) => row.photo_id).map(path));
  return new Map<string, PosterChoice>(rows.map((row) => [
    row.event_id,
    { scene: row.scene, photoId: row.photo_id, photoUrl: row.photo_id ? urls.get(path(row)) : undefined },
  ]));
}

/** Null when they could not be read, which is not the same as having none. */
export async function loadPhotos(supabase: SupabaseClient, userId: string, eventId: string): Promise<EntryPhoto[] | null> {
  const { data, error } = await supabase.from("log_photos").select("id")
    .eq("user_id", userId).eq("event_id", eventId).order("created_at");
  if (error) {
    console.error("Could not load the photos:", error.message);
    return null;
  }
  const urls = await sign(supabase, data.map(({ id }) => photoPath(userId, eventId, id)));
  return data.map(({ id }) => ({ id, url: urls.get(photoPath(userId, eventId, id)) }));
}

export function withPoster<T extends { id: string } | null | undefined>(event: T, posters: Map<string, PosterChoice>): T {
  const custom = event && posters.get(event.id);
  return custom ? { ...event, custom } : event;
}
