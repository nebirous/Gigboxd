import { Poster } from "@/components/ui/poster";
import { Rating } from "@/components/ui/rating";
import { notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { ArrowLeft, MapPin, Calendar, Music } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatEventDate, today } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { loadPhotos, loadPosters } from "@/lib/entry-media";
import type { EntryNotes } from "@/lib/types";
import { DeleteEntry } from "./delete-entry";
import { EntryMedia } from "./entry-media";

interface EventPageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
}

// A festival's whole line-up would push everything else off a phone's screen.
const SHOWN_ARTISTS = 8;

interface LineupLink {
  is_headliner: boolean;
  artists: { id: string; name: string } | null;
}

export default async function EventPage({ params, searchParams }: EventPageProps) {
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const { locale, t } = await getI18n();

  const { data: event } = await supabase
    .from("events")
    .select("*, venues(*), event_artists(is_headliner, artists(id, name))")
    .eq("id", id)
    .single();

  if (!event) {
    notFound();
  }

  const { data: auth } = await supabase.auth.getClaims();
  const entry = auth?.claims
    ? await supabase
        .from("logs")
        .select("status, rating, log_notes ( body ), log_artist_ratings ( artist_id, rating )")
        .eq("user_id", auth.claims.sub)
        .eq("event_id", id)
        .maybeSingle()
    : null;
  // Saying "not in your diary" when we could not read it would invite a second, overwriting entry.
  if (entry?.error) throw new Error("Could not load your saved log for this event.");
  const log = entry?.data;
  const notes = (log?.log_notes as unknown as EntryNotes)?.body;

  const userId = auth?.claims.sub;
  const [photos, posters] = log && userId
    ? await Promise.all([loadPhotos(supabase, userId, id), loadPosters(supabase, userId, id)])
    : [null, null];
  const choice = posters?.get(id) ?? null;
  const image = choice ? choice.photoUrl : event.image_url;

  const venue = event.venues;
  const location = [venue?.name, venue?.city, venue?.country].filter(Boolean).join(", ");
  const links = (event.event_artists ?? []) as unknown as LineupLink[];
  const artists = [...links].sort((a, b) => Number(b.is_headliner) - Number(a.is_headliner));
  const ratings = new Map((log?.log_artist_ratings ?? []).map(({ artist_id, rating }) => [artist_id, rating]));
  const currentDate = today();
  const isUpcoming = event.date > currentDate;
  const isPast = (event.end_date ?? event.date) < currentDate;
  const planPassed = log?.status === "Going" && isPast;
  const formHref = `/log/new?eventId=${event.id}`;

  return (
    <div className="pb-20">
      {/* Backdrop que se funde con el fondo */}
      {image && (
        <div className="relative h-56 w-full overflow-hidden md:h-96">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" aria-hidden className="mx-auto h-full w-full max-w-6xl object-cover opacity-55" />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,var(--background)_75%)]" />
        </div>
      )}

      <div className={`relative mx-auto max-w-5xl px-4 sm:px-6 ${image ? "-mt-24" : "pt-8"}`}>
        {error && (
          <div role="alert" className="mb-6 rounded-md border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {t.event.deleteError}
          </div>
        )}
        <div className="grid grid-cols-[110px_1fr] gap-5 md:grid-cols-[200px_1fr_260px] md:gap-8">
          <Poster event={{ ...event, custom: choice }} className="self-start shadow-2xl shadow-black" />

          <div>
            <h1 className="font-display text-3xl font-semibold leading-tight text-white md:text-4xl">{event.title}</h1>
            <p className="mt-3 flex items-start gap-2 text-zinc-300">
              <Calendar className="mt-1 h-4 w-4 shrink-0 text-zinc-500" />
              <span>
                {formatEventDate(event.date, locale, event.end_date)}
                {isUpcoming && <span className="text-accent"> · {t.event.upcoming}</span>}
                {event.is_festival && <span className="text-neon-green"> · Festival</span>}
              </span>
            </p>
            <p className="mt-1 flex items-start gap-2 text-zinc-300">
              <MapPin className="mt-1 h-4 w-4 shrink-0 text-zinc-500" />
              {location || t.event.unknownVenue}
              {venue?.verified === false && <span className="text-sm text-zinc-500">· {t.venue.unverified}</span>}
            </p>
            {artists.length > 0 && (
              <div className="mt-1 flex items-start gap-2 text-zinc-300">
                <Music className="mt-1 h-4 w-4 shrink-0 text-zinc-500" />
                <div className="min-w-0">
                  <ArtistNames artists={artists.slice(0, SHOWN_ARTISTS)} />
                  {artists.length > SHOWN_ARTISTS && (
                    <details>
                      <summary className="cursor-pointer py-1.5 text-sm font-semibold text-zinc-400 hover:text-white">
                        {t.artist.more.replace("{n}", String(artists.length - SHOWN_ARTISTS))}
                      </summary>
                      <ArtistNames artists={artists.slice(SHOWN_ARTISTS)} />
                    </details>
                  )}
                </div>
              </div>
            )}
          </div>

          <aside className="col-span-2 self-start md:col-span-1">
            <div className="rounded-md border border-zinc-800 bg-zinc-900 p-4">
              {log ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-zinc-400">{t.event.yourEntry}</h2>
                    <span className="text-sm font-semibold text-white">
                      {log.status === "Going" ? t.log.going : t.log.attended}
                    </span>
                  </div>
                  {log.rating != null && <Rating value={log.rating} readonly size={22} />}
                  {ratings.size > 0 && (
                    <div className="space-y-2 border-t border-zinc-800 pt-3">
                      <h3 className="text-sm font-semibold text-zinc-400">{t.log.artistRatings}</h3>
                      <ul className="space-y-2">
                        {artists.map(({ artists: artist }) => {
                          if (!artist) return null;
                          const score = ratings.get(artist.id);
                          return score != null && (
                            <li key={artist.id} className="flex flex-wrap items-center justify-between gap-1 text-sm">
                              <Link href={`/artist/${artist.id}`} className="wrap-anywhere hover:underline">{artist.name}</Link>
                              <Rating value={score} readonly size={16} />
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                  {notes && <p className="whitespace-pre-wrap break-words text-sm text-zinc-200">{notes}</p>}
                  {planPassed && <p className="text-sm text-accent">{t.event.didYouGo}</p>}
                  <Link href={formHref} className="block">
                    <Button variant={planPassed ? "neon" : "secondary"} className="w-full">
                      {planPassed ? t.event.confirmAttendance : t.event.edit}
                    </Button>
                  </Link>
                  <DeleteEntry eventId={event.id} />
                </div>
              ) : (
                <div className="space-y-3 text-center">
                  <p className="text-sm text-zinc-400">{isUpcoming ? t.event.willYouGo : t.event.wereYouThere}</p>
                  <Link href={formHref} className="block">
                    <Button variant="neon" className="w-full">{t.event.add}</Button>
                  </Link>
                </div>
              )}
            </div>
            <Link href="/discover" className="mt-1 flex items-center justify-center gap-1.5 py-2.5 text-sm text-zinc-500 hover:text-white">
              <ArrowLeft size={14} /> {t.event.back}
            </Link>
          </aside>
        </div>
        {userId && photos && (
          <EntryMedia
            event={{
              id: event.id, title: event.title, date: event.date, end_date: event.end_date, image_url: event.image_url,
              is_festival: event.is_festival, venues: venue && { name: venue.name, city: venue.city },
              event_artists: links.map((link) => ({ is_headliner: link.is_headliner, artists: link.artists })),
            }}
            userId={userId}
            photos={photos}
            choice={choice}
          />
        )}
      </div>
    </div>
  );
}

function ArtistNames({ artists }: { artists: LineupLink[] }) {
  return artists.flatMap(({ artists: artist }) => (artist ? [artist] : [])).map((artist, index) => (
    <span key={artist.id}>
      {index > 0 && ", "}
      <Link href={`/artist/${artist.id}`} className="hover:text-white hover:underline">{artist.name}</Link>
    </span>
  ));
}
