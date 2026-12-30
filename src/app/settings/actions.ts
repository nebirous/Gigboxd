"use server";

import { revalidatePath } from "next/cache";
import { readProfile, type ProfileErrors } from "@/lib/profile-validation";
import { createClient } from "@/utils/supabase/server";

const BUCKET = "avatars";
const MAX_AVATAR_BYTES = 900_000;

type SaveResult = { ok: true } | { ok: false; errors?: ProfileErrors };

const isJpeg = async (file: File) => {
  const [a, b, c] = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  return a === 0xff && b === 0xd8 && c === 0xff;
};

export async function saveProfile(form: FormData): Promise<SaveResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return { ok: false };
  const userId = auth.claims.sub;

  const { profile, errors } = readProfile(form);
  const photo = form.get("avatar");
  const newPhoto = photo instanceof File && photo.size > 0 ? photo : null;
  if (newPhoto && (newPhoto.size > MAX_AVATAR_BYTES || !(await isJpeg(newPhoto)))) errors.avatar = "photo";
  if (Object.keys(errors).length) return { ok: false, errors };

  const files = supabase.storage.from(BUCKET);
  // A new name each time, so nobody keeps seeing the old picture from their cache.
  const path = newPhoto && `${userId}/${crypto.randomUUID()}.jpg`;
  if (path) {
    const { error } = await files.upload(path, newPhoto, { contentType: "image/jpeg" });
    if (error) {
      console.error("Failed to upload the profile picture:", error);
      return { ok: false, errors: { avatar: "photo" } };
    }
  }

  const removing = !path && form.get("removeAvatar") === "true";
  const avatar = path ? { avatar_url: files.getPublicUrl(path).data.publicUrl } : removing ? { avatar_url: null } : {};
  const { error } = await supabase.from("profiles").update({ ...profile, ...avatar }).eq("id", userId).select("id").single();

  if (error) {
    if (path) await files.remove([path]);
    if (error.code === "23505") return { ok: false, errors: { username: "usernameTaken" } };
    console.error("Failed to save the profile:", error);
    return { ok: false };
  }

  // The profile is already saved: a picture left behind is not worth an error.
  if (path || removing) {
    const { data: stored } = await files.list(userId);
    const old = (stored ?? []).map(({ name }) => `${userId}/${name}`).filter((name) => name !== path);
    if (old.length) await files.remove(old);
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
