import { formatEventDate } from "@/lib/format";
import type { EventSummary } from "@/lib/types";
import { notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { searchFutureEvents, searchPastEvents } from "@/lib/cache";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Poster } from "@/components/ui/poster";
import type { Locale } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";

interface ArtistPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function ArtistPage({ params }: ArtistPageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const { locale, t } = await getI18n();

  const { data: artist } = await supabase
    .from("artists")
    .select("*")
    .eq("id", id)
    .single();

  if (!artist) {
    notFound();
  }

  const [futureEvents, pastEvents] = await Promise.all([
    searchFutureEvents(artist.name),
    searchPastEvents(artist.name),
  ]);

  return (
    <main className="mx-auto max-w-5xl px-4 pb-20 pt-6 sm:px-6">
      <Link href="/discover" className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white">
        <ArrowLeft size={14} /> {t.artist.back}
      </Link>

      <header className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
        {artist.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={artist.image_url} alt="" className="aspect-video w-full rounded-xl object-cover sm:w-80" />
        )}
        <div className="min-w-0">
          <h1 className="font-display text-4xl font-semibold leading-tight text-white wrap-anywhere md:text-5xl">{artist.name}</h1>
          {artist.genres?.length > 0 && <p className="mt-2 text-zinc-400">{artist.genres.slice(0, 3).join(", ")}</p>}
        </div>
      </header>

      <Concerts title={t.artist.upcoming} empty={t.artist.noUpcoming} events={futureEvents.slice(0, 4)} locale={locale} unknownVenue={t.event.unknownVenue} />
      <Concerts title={t.artist.past} empty={t.artist.noPast} events={pastEvents.slice(0, 6)} locale={locale} unknownVenue={t.event.unknownVenue} />
    </main>
  );
}

function Concerts({ title, empty, events, locale, unknownVenue }: {
  title: string;
  empty: string;
  events: EventSummary[];
  locale: Locale;
  unknownVenue: string;
}) {
  return (
    <section className="mt-10">
      <h2 className="mb-3 border-b border-zinc-800 pb-2 font-display text-xl font-semibold text-white">{title}</h2>
      {events.length > 0 ? (
        <ul className="grid grid-cols-1 gap-x-6 md:grid-cols-2">
          {events.map((event) => (
            <li key={event.id}>
              <Link href={`/event/${event.id}`} className="flex items-center gap-4 rounded-lg p-2 hover:bg-zinc-900">
                <span aria-hidden className="shrink-0"><Poster event={event} className="w-14" /></span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-white">{event.title}</span>
                  <span className="block text-sm text-zinc-300">
                    {formatEventDate(event.date, locale, event.end_date)}
                    {event.is_festival && <span className="text-neon-green"> · Festival</span>}
                  </span>
                  <span className="block truncate text-sm text-zinc-400">
                    {[event.venues?.name ?? unknownVenue, event.venues?.city].filter(Boolean).join(", ")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-zinc-400">{empty}</p>
      )}
    </section>
  );
}
