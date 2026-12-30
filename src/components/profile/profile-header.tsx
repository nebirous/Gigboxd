import type { DiaryLog } from "@/lib/types";
import { createClient } from "@/utils/supabase/server";
import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { Avatar } from "./avatar";
import { logout } from "@/app/login/actions";
import { toggleFollow } from "@/app/profile/[username]/actions";

const smallButton = "block rounded-lg border border-zinc-700 px-3 py-1.5 text-sm font-semibold text-zinc-400 hover:text-white";

interface ProfileHeaderProps {
  userId?: string;
  username?: string;
  currentPath: string; // e.g. "/profile", "/profile/username", "/profile/username/gigs"
}

export async function ProfileHeader({ userId, username, currentPath }: ProfileHeaderProps) {
  const supabase = await createClient();
  const { t } = await getI18n();
  const { data: sessionData } = await supabase.auth.getClaims();
  const currentUserId = sessionData?.claims?.sub;

  let profile;
  if (userId) {
    const { data } = await supabase.from("profiles").select("*").eq("id", userId).single();
    profile = data;
  } else if (username) {
    const { data } = await supabase.from("profiles").select("*").eq("username", username).single();
    profile = data;
  }

  if (!profile) {
    return null; // Or some fallback
  }

  const isOwnProfile = currentUserId === profile.id;

  // Check follow status
  let isFollowing = false;
  if (!isOwnProfile && currentUserId) {
    const { data: followRecord } = await supabase
      .from("follows")
      .select("*")
      .match({ follower_id: currentUserId, following_id: profile.id })
      .single();

    isFollowing = !!followRecord;
  }

  // Fetch followers/following counts
  const { count: followersCount } = await supabase
    .from("follows")
    .select("*", { count: "exact", head: true })
    .eq("following_id", profile.id);

  const { count: followingCount } = await supabase
    .from("follows")
    .select("*", { count: "exact", head: true })
    .eq("follower_id", profile.id);

  // Fetch logs for stats (only attended)
  const { data: logs } = await supabase
    .from("logs")
    .select(
      `
      *,
      events (
        *,
        event_artists (
          artist_id
        )
      )
    `
    )
    .eq("user_id", profile.id)
    .eq("status", "Attended");

  let concertsCount = 0;
  let festivalsCount = 0;
  const uniqueArtistIds = new Set<string>();

  if (logs) {
    logs.forEach((log: DiaryLog) => {
      // A festival is not also a concert, and its line-up says nothing about who was watched.
      if (log.events?.is_festival) {
        festivalsCount++;
        return;
      }
      concertsCount++;
      if (log.events?.event_artists) {
        log.events.event_artists.forEach((ea) => {
          if (ea.artist_id) uniqueArtistIds.add(ea.artist_id);
        });
      }
    });
  }

  const bandsCount = uniqueArtistIds.size;
  const handleFollowToggle = toggleFollow.bind(null, profile.id, isFollowing);

  const isHidden = !isOwnProfile && !profile.is_public;
  const isDiaryActive = currentPath.endsWith("/gigs");

  return (
    <>
      <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-6 pb-6">
        <div className="flex items-center gap-4 sm:gap-6">
          <Avatar url={profile.avatar_url} />
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold leading-tight text-white wrap-anywhere">
              {profile.full_name || profile.username}
            </h1>
            <p className="text-sm text-zinc-400 wrap-anywhere">
              @{profile.username}{profile.location && ` · ${profile.location}`}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {isOwnProfile ? (
                <>
                  <Link href="/settings" className={smallButton}>{t.profile.edit}</Link>
                  <form action={logout}>
                    <button className={smallButton}>{t.profile.logout}</button>
                  </form>
                </>
              ) : (
                <form action={handleFollowToggle}>
                  <button
                    type="submit"
                    className={isFollowing ? smallButton : "rounded-lg border border-accent px-3 py-1.5 text-sm font-semibold text-accent hover:bg-accent/10"}
                  >
                    {isFollowing ? t.profile.unfollow : t.profile.follow}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        <dl className="flex w-full max-w-sm justify-around pb-1 md:w-auto md:max-w-none md:gap-x-8">
          {([
            // Nobody else can count a private diary: zeros would be false.
            ...(isHidden ? [] : [
              ["concerts", concertsCount],
              ["bands", bandsCount],
              ["festivals", festivalsCount],
            ] as const),
            ["followers", followersCount ?? 0],
            ["following", followingCount ?? 0],
          ] as const).map(([key, count]) => (
            <div key={key} className="flex flex-col-reverse text-center">
              <dt className="text-xs text-zinc-400 sm:text-sm">{t.profile[key]}</dt>
              <dd className="font-display text-2xl leading-tight text-white">{count}</dd>
            </div>
          ))}
        </dl>
      </div>

      {profile.bio && <p className="mb-6 max-w-2xl whitespace-pre-line text-zinc-300 wrap-anywhere">{profile.bio}</p>}

      <nav aria-label={t.profile.sections} className="mb-8 flex justify-center gap-6 border-b border-zinc-800 md:justify-start">
        {([
          ["profile", isOwnProfile ? "/profile" : `/profile/${profile.username}`, !isDiaryActive],
          ["diary", `/profile/${profile.username}/gigs`, isDiaryActive],
        ] as const).map(([key, href, isActive]) => (
          <Link
            key={key}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`-mb-px border-b-2 pb-2.5 font-semibold ${isActive ? "border-accent text-white" : "border-transparent text-zinc-400 hover:text-white"}`}
          >
            {t.profile[key]}
          </Link>
        ))}
      </nav>
    </>
  );
}
