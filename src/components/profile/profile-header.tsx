import type { DiaryLog } from "@/lib/types";
import { createClient } from "@/utils/supabase/server";
import { User } from "lucide-react";
import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { logout } from "@/app/login/actions";
import { toggleFollow } from "@/app/profile/[username]/actions";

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

  const isDiaryActive = currentPath.endsWith("/gigs");

  return (
    <>
      <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-6 pb-6">
        <div className="flex items-center gap-6">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-zinc-800 text-zinc-500 overflow-hidden border border-zinc-700 shrink-0">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <User size={40} />
            )}
          </div>
          <div className="flex flex-col pb-1">
            <h1 className="text-3xl font-semibold text-white font-display">
              {profile.full_name || profile.username}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
              {!isOwnProfile ? (
                <form action={handleFollowToggle}>
                  <button
                    type="submit"
                    className={`text-sm font-semibold border rounded-lg px-3 py-1 transition-colors ${
                      isFollowing
                        ? "border-zinc-700 text-zinc-400 hover:text-white"
                        : "border-accent text-accent hover:bg-accent/10"
                    }`}
                  >
                    {isFollowing ? t.profile.unfollow : t.profile.follow}
                  </button>
                </form>
              ) : (
                <form action={logout}>
                  <button className="text-sm font-semibold text-zinc-400 hover:text-white border border-zinc-700 rounded-lg px-3 py-1">
                    {t.profile.logout}
                  </button>
                </form>
              )}
              <span className="text-sm text-zinc-400 wrap-anywhere">@{profile.username}</span>
            </div>
          </div>
        </div>

        <dl className="grid w-full max-w-sm grid-cols-5 pb-1 md:flex md:w-auto md:max-w-none md:gap-x-8">
          {([
            ["concerts", concertsCount],
            ["bands", bandsCount],
            ["festivals", festivalsCount],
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
