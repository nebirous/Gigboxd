import { createClient } from "@/utils/supabase/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ProfileHeader } from "@/components/profile/profile-header";
import { DiaryFilters } from "@/components/profile/diary-filters";
import { TimelineNight } from "@/components/profile/diary-timeline";
import { artistNames, buildDiary, type Count, type DiaryEntry, type DiaryFilter, type Night } from "@/lib/diary";
import { loadPosters, withPoster } from "@/lib/entry-media";
import { formatEventDate, today } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";

interface GigsPageProps {
  params: Promise<{ username: string }>;
  searchParams: Promise<DiaryFilter>;
}

export default async function DiaryTimelinePage({ params, searchParams }: GigsPageProps) {
  const { username } = await params;
  const filter = await searchParams;
  const { locale, t } = await getI18n();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("id, is_public").eq("username", username).single();
  if (!profile) notFound();

  // Everything at once: the figures need the whole history. Supabase caps a reply at 1000 rows.
  const { data, error } = await supabase
    .from("logs")
    .select(
      `id, status, rating, log_notes ( body ),
       events ( id, title, date, end_date, image_url, is_festival,
         venues ( id, name, city ),
         event_artists ( is_headliner, artists ( id, name ) ) )`
    )
    .eq("user_id", profile.id);

  if (error) console.error("Error fetching the diary:", error);

  // Plans say where someone is going to be, so only their owner sees them. The same goes for chosen posters.
  const isOwner = auth.claims.sub === profile.id;
  const posters = isOwner ? await loadPosters(supabase, profile.id) : new Map();
  const entries = ((data ?? []) as unknown as DiaryEntry[]).map((entry) => ({ ...entry, events: withPoster(entry.events, posters) }));
  const diary = buildDiary(entries, today(), filter);
  const path = `/profile/${username}/gigs`;

  const yearHref = (year?: string) => {
    const query = new URLSearchParams(
      Object.entries({ ...filter, year }).filter((pair): pair is [string, string] => Boolean(pair[1]))
    );
    return `${path}?${query}`;
  };

  return (
    <div className="bg-zinc-950 pb-12 text-zinc-200">
      <main className="mx-auto max-w-3xl p-4 pt-8 sm:px-6">
        <ProfileHeader username={username} currentPath={path} />

        {!isOwner && !profile.is_public ? (
          <p className="py-10 text-center text-zinc-400">{t.profile.isPrivate}</p>
        ) : error ? (
          <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {t.diary.loadError}
          </div>
        ) : (
          <>
            {isOwner && diary.toConfirm.length > 0 && (
              <Plans title={t.diary.toConfirm} nights={diary.toConfirm} locale={locale} href={(n) => `/log/new?eventId=${n.events.id}`} />
            )}
            {isOwner && diary.upcoming.length > 0 && (
              <Plans title={t.diary.upcoming} nights={diary.upcoming} locale={locale} href={(n) => `/event/${n.events.id}`} />
            )}

            {diary.years.length > 1 && (
              <nav aria-label={t.diary.years} className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
                {[undefined, ...diary.years].map((year) => (
                  <Link
                    key={year ?? "all"}
                    href={yearHref(year)}
                    scroll={false}
                    aria-current={(filter.year || undefined) === year ? "true" : undefined}
                    className={`shrink-0 rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                      (filter.year || undefined) === year ? "border-accent text-white" : "border-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {year ?? t.diary.allYears}
                  </Link>
                ))}
              </nav>
            )}

            <DiaryFilters showNotes={isOwner} />

            {diary.total > 0 ? (
              <>
                <p className="mb-3 text-sm text-zinc-400">
                  {diary.total === 1 ? t.diary.oneNight : t.diary.nights.replace("{count}", String(diary.total))}
                </p>
                <dl className="mb-8 grid gap-2 sm:grid-cols-3">
                  <Stat label={t.diary.topArtist} ranking={diary.stats.artists} empty={t.diary.noRepeat} />
                  <Stat label={t.diary.topVenue} ranking={diary.stats.venues} empty={t.diary.noRepeat} />
                  <div className="rounded-xl border border-zinc-800 p-3">
                    <dt className="text-xs font-semibold text-zinc-400">{t.diary.cities}</dt>
                    <dd className="mt-1 text-sm text-white">
                      {diary.stats.cities.slice(0, 3).map((city) => `${city.name} (${city.count})`).join(", ") || "—"}
                      {diary.stats.cities.length > 3 && ` +${diary.stats.cities.length - 3}`}
                    </dd>
                  </div>
                </dl>

                {diary.groups.map((group) => (
                  <section key={group.year} className="mb-8">
                    <h2 className="mb-3 font-display text-2xl font-semibold text-white">{group.year}</h2>
                    <ol className="ml-2 space-y-3 border-l border-zinc-800">
                      {group.nights.map((night) => (
                        <TimelineNight key={night.id} night={night} locale={locale} />
                      ))}
                    </ol>
                  </section>
                ))}
              </>
            ) : (
              <div className="rounded-xl border border-zinc-800/50 bg-zinc-900/20 px-4 py-16 text-center">
                <p className="text-zinc-400">{diary.years.length > 0 ? t.diary.noMatches : t.diary.empty}</p>
                <Link
                  href={diary.years.length > 0 ? path : "/discover"}
                  className="mt-3 inline-block text-sm font-medium text-accent hover:text-white"
                >
                  {diary.years.length > 0 ? t.diary.clear : t.diary.find}
                </Link>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Stat({ label, ranking, empty }: { label: string; ranking: Count[]; empty: string }) {
  // Calling a single visit a favourite would say nothing.
  const [top] = ranking;
  return (
    <div className="rounded-xl border border-zinc-800 p-3">
      <dt className="text-xs font-semibold text-zinc-400">{label}</dt>
      <dd className="mt-1 text-sm text-white">{top && top.count > 1 ? `${top.name} (${top.count})` : empty}</dd>
    </div>
  );
}

function Plans({ title, nights, locale, href }: {
  title: string;
  nights: Night[];
  locale: "es" | "en";
  href: (night: Night) => string;
}) {
  return (
    <section className="mb-6 rounded-xl border border-accent/30 p-3">
      <h2 className="mb-2 text-sm font-semibold text-accent">{title}</h2>
      <ul className="divide-y divide-zinc-800">
        {nights.map((night) => (
          <li key={night.id}>
            <Link href={href(night)} className="flex gap-3 py-2 text-sm hover:text-white">
              <span className="text-right text-zinc-400">{formatEventDate(night.events.date, locale, night.events.end_date)}</span>
              <span className="truncate text-white">{artistNames(night).join(", ") || night.events.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
