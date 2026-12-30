import { redirect } from "next/navigation";
import { ProfileView } from "@/components/profile/profile-view";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/utils/supabase/server";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("id, username, is_public").eq("id", auth.claims.sub).single();
  if (!profile) {
    const { t } = await getI18n();
    return (
      <main className="mx-auto max-w-5xl p-4 pt-10 sm:px-6">
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {t.profile.loadError}
        </p>
      </main>
    );
  }

  return <ProfileView profile={profile} isOwner path="/profile" />;
}
