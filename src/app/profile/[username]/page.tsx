import { notFound, redirect } from "next/navigation";
import { ProfileView } from "@/components/profile/profile-view";
import { createClient } from "@/utils/supabase/server";

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

export default async function UserProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("id, username, is_public").eq("username", username).single();
  if (!profile) notFound();

  return <ProfileView profile={profile} isOwner={auth.claims.sub === profile.id} path={`/profile/${username}`} />;
}
