import Link from "next/link";
import { BestGigsSection, type BestGigEntry } from "@/components/profile/best-gigs-section";
import { ProfileHeader } from "@/components/profile/profile-header";
import { Poster } from "@/components/ui/poster";
import { Rating } from "@/components/ui/rating";
import { loadPosters, withPoster } from "@/lib/entry-media";
import { isGeneratedUsername } from "@/lib/profile-validation";
import { getI18n } from "@/lib/i18n/server";
import type { AttendedLog } from "@/lib/types";
import { createClient } from "@/utils/supabase/server";

const EVENT = `events ( id, title, date, end_date, image_url, is_festival,
  venues ( name, city ),
  event_artists ( is_headliner, artists ( id, name ) ) )`;

const SHOWN = 6;

interface ProfileViewProps {
  profile: { id: string; username: string; is_public: boolean };
  isOwner: boolean;
  path: string;
}

/** The same page for your own profile and for anyone else's. */
export async function ProfileView({ profile, isOwner, path }: ProfileViewProps) {
  const supabase = await createClient();
  const { t } = await getI18n();

  if (!isOwner && !profile.is_public) {
    return (
      <main className="mx-auto max-w-5xl p-4 pb-16 pt-10 sm:px-6">
        <ProfileHeader userId={profile.id} currentPath={path} />
        <p className="py-10 text-center text-zinc-400">{t.profile.isPrivate}</p>
      </main>
    );
  }

  // Chosen posters and photos are only for their owner.
  const [savedLogs, savedGigs, posters] = await Promise.all([
    supabase.from("logs").select(`id, event_id, rating, ${EVENT}`).eq("user_id", profile.id).eq("status", "Attended"),
    supabase.from("best_gigs").select(`id, event_id, position, ${EVENT}`).eq("user_id", profile.id).order("position"),
    isOwner ? loadPosters(supabase, profile.id) : new Map(),
  ]);

  for (const { error } of [savedLogs, savedGigs]) {
    if (error) console.error("Could not load the profile:", error.message);
  }

  // By the night itself: adding an old concert today does not make it recent.
  const logs = ((savedLogs.data ?? []) as unknown as AttendedLog[])
    .flatMap((log) => (log.events ? [{ ...log, events: withPoster(log.events, posters) }] : []))
    .sort((a, b) => b.events.date.localeCompare(a.events.date));
  const favourites = ((savedGigs.data ?? []) as unknown as BestGigEntry[])
    .map((gig) => ({ ...gig, events: withPoster(gig.events, posters) }));

  const all = `/profile/${profile.username}/gigs`;

  return (
    <main className="mx-auto max-w-5xl p-4 pb-16 pt-10 sm:px-6">
      <ProfileHeader userId={profile.id} currentPath={path} />

      {isOwner && isGeneratedUsername(profile.username) && (
        <Link href="/settings" className="mb-8 block rounded-xl border border-accent/40 px-4 py-3 hover:border-accent">
          <span className="block font-semibold text-accent">{t.profile.pickUsername}</span>
          <span className="block text-sm text-zinc-300">{t.profile.pickUsernameHint}</span>
        </Link>
      )}

      {(savedLogs.error || savedGigs.error) && (
        <p role="alert" className="mb-8 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {t.profile.loadError}
        </p>
      )}

      <div className="space-y-10">
        {/* An empty shelf would claim there is nothing, when we just could not read it. */}
        {!savedGigs.error && <BestGigsSection bestGigs={favourites} logs={logs} isOwnProfile={isOwner} />}

        {!savedLogs.error && (
          <>
            <Shelf
              title={t.profile.latest}
              logs={logs.filter((log) => !log.events.is_festival)}
              href={`${all}?type=gig`}
              linkLabel={t.profile.seeAllConcerts}
              linkText={t.profile.seeAll}
              empty={t.profile.noConcerts}
              find={isOwner ? t.profile.find : undefined}
            />
            <Shelf
              title={t.profile.festivals}
              logs={logs.filter((log) => log.events.is_festival)}
              href={`${all}?type=festival`}
              linkLabel={t.profile.seeAllFestivals}
              linkText={t.profile.seeAll}
              empty={t.profile.noFestivals}
              find={isOwner ? t.profile.findFestival : undefined}
            />
          </>
        )}
      </div>
    </main>
  );
}

interface ShelfProps {
  title: string;
  logs: (AttendedLog & { events: NonNullable<AttendedLog["events"]> })[];
  href: string;
  linkLabel: string;
  linkText: string;
  empty: string;
  find?: string;
}

function Shelf({ title, logs, href, linkLabel, linkText, empty, find }: ShelfProps) {
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between border-b border-zinc-800 pb-2">
        <h2 className="font-display text-xl font-semibold text-white">{title}</h2>
        {logs.length > 0 && (
          <Link href={href} aria-label={linkLabel} className="-my-2 py-2 pl-3 text-sm text-zinc-400 hover:text-white">{linkText}</Link>
        )}
      </div>
      {logs.length > 0 ? (
        <ul className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {logs.slice(0, SHOWN).map((log) => (
            <li key={log.id}>
              <Link href={`/event/${log.events.id}`} className="block"><Poster event={log.events} /></Link>
              {log.rating != null && <div className="mt-1.5 flex"><Rating value={log.rating} readonly size={14} /></div>}
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-zinc-800 px-4 py-10 text-center">
          <p className="text-zinc-400">{empty}</p>
          {find && <Link href="/discover" className="mt-2 inline-block text-sm font-semibold text-accent hover:text-white">{find}</Link>}
        </div>
      )}
    </section>
  );
}
