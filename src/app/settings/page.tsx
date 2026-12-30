import { redirect } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/utils/supabase/server";
import { ProfileForm } from "./profile-form";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login?next=/settings");

  const { t } = await getI18n();
  const { data: profile } = await supabase
    .from("profiles")
    .select("username, full_name, avatar_url, bio, location, is_public")
    .eq("id", auth.claims.sub)
    .single();

  return (
    <main className="mx-auto max-w-xl px-4 pb-20 pt-8">
      <h1 className="mb-6 font-display text-3xl font-semibold text-white">{t.settings.title}</h1>
      {/* A blank form would wipe what is saved. */}
      {profile ? <ProfileForm profile={profile} /> : <p role="alert" className="text-red-300">{t.profile.loadError}</p>}
    </main>
  );
}
