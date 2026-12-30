"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Search as SearchIcon, Music, Calendar, User, WifiOff } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { Poster } from "@/components/ui/poster";
import { useI18n } from "@/components/i18n-provider";
import { Card, CardContent } from "@/components/ui/card";
import { findConcerts } from "@/app/actions/search-events";
import { formatEventDate } from "@/lib/format";
import type { Concert } from "@/lib/search-concerts";
import type { ArtistSummary } from "@/lib/types";

const inputClass =
  "bg-zinc-900/50 border border-zinc-700/50 text-white placeholder:text-zinc-500 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/50";

export default function DiscoverPage() {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState("");
  const [when, setWhen] = useState<"past" | "upcoming">("past");
  const [city, setCity] = useState("");
  const [year, setYear] = useState("");
  const [found, setFound] = useState<{ key: string; concerts: Concert[]; artists: ArtistSummary[]; failed: boolean }>();

  const request = JSON.stringify({ query: query.trim(), when, city: city.trim(), year });
  const debounced = useDebounce(request, 400);
  const isSearching = query.trim().length >= 2;

  useEffect(() => {
    const filters = JSON.parse(debounced);
    if (filters.query.length < 2) return;

    let stale = false;
    (async () => {
      try {
        const [concerts, response] = await Promise.all([
          findConcerts(filters),
          fetch(`/api/search/artists?q=${encodeURIComponent(filters.query)}`),
        ]);
        if (!response.ok) throw new Error("Artist search failed");
        const { artists } = await response.json();
        if (!stale) setFound({ key: debounced, concerts, artists: (artists ?? []).slice(0, 5), failed: false });
      } catch (error) {
        console.error("Search failed:", error);
        if (!stale) setFound({ key: debounced, concerts: [], artists: [], failed: true });
      }
    })();

    // A slower, older search must not overwrite a newer one.
    return () => {
      stale = true;
    };
  }, [debounced]);

  const isLoading = isSearching && found?.key !== request;
  const results = isSearching && !isLoading ? found : undefined;

  return (
    <div className="p-4 pt-8 md:p-8 max-w-3xl mx-auto">
      <header className="mb-6">
        <h1 className="text-3xl font-display font-semibold text-white mb-2">{t.discover.title}</h1>
        <p className="text-zinc-400">{t.discover.subtitle}</p>
      </header>

      <div className="relative mb-3">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.discover.placeholder}
          aria-label={t.discover.placeholder}
          className={`w-full h-14 pl-12 pr-12 rounded-2xl ${inputClass}`}
        />
        {isLoading && (
          <div className="absolute right-4 top-1/2 -mt-2.5 h-5 w-5 animate-spin rounded-full border-2 border-zinc-500 border-t-neon-cyan" />
        )}
      </div>

      <div className="mb-8 flex flex-wrap items-center gap-2">
        <div className="flex w-full gap-2 sm:w-auto">
          {(["past", "upcoming"] as const).map((option) => (
            <button
              key={option}
              onClick={() => setWhen(option)}
              aria-pressed={when === option}
              className={`h-11 flex-1 rounded-lg border px-4 text-sm font-semibold transition-colors ${
                when === option ? "border-neon-cyan text-white" : "border-zinc-700/50 text-zinc-400 hover:text-white"
              }`}
            >
              {t.discover[option]}
            </button>
          ))}
        </div>
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder={t.discover.city}
          aria-label={t.discover.city}
          className={`h-11 min-w-0 flex-1 rounded-lg px-3 text-sm ${inputClass}`}
        />
        <input
          value={year}
          onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))}
          placeholder={t.discover.year}
          aria-label={t.discover.year}
          inputMode="numeric"
          maxLength={4}
          className={`h-11 w-24 rounded-lg px-3 text-sm ${inputClass}`}
        />
      </div>

      {results?.failed && (
        <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{t.discover.error}</p>
        </div>
      )}

      {results && !results.failed && results.concerts.length === 0 && (
        <div className="py-8 text-center text-zinc-500">
          <p>{t.discover.noResults.replace("{query}", query.trim())}</p>
          <p className="mt-1 text-sm">{t.discover.noResultsHint}</p>
        </div>
      )}

      {results && results.concerts.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-400">{t.discover.concerts}</h2>
          <div className="flex flex-col gap-3">
            {results.concerts.map((concert) => (
              <Result
                key={concert.id}
                href={`/event/${concert.id}`}
                image={<Poster event={concert} className="w-12" />}
                title={(!concert.is_festival && concert.event_artists.map((link) => link.artists?.name).filter(Boolean).join(", ")) || concert.title}
                detail={[!concert.is_festival && concert.title, concert.venues?.name, concert.venues?.city].filter(Boolean).join(" · ")}
                meta={formatEventDate(concert.date, locale, concert.end_date)}
                icon={<Calendar className="h-3.5 w-3.5 shrink-0" />}
              />
            ))}
          </div>
        </section>
      )}

      {results && results.artists.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-400">{t.discover.artists}</h2>
          <div className="flex flex-col gap-3">
            {results.artists.map((artist) => (
              <Result
                key={artist.id}
                href={`/artist/${artist.id}`}
                imageUrl={artist.image_url}
                title={artist.name}
                meta={artist.disambiguation || t.discover.artist}
                icon={<User className="h-3.5 w-3.5 shrink-0" />}
              />
            ))}
          </div>
        </section>
      )}

      {!isSearching && (
        <div className="py-12 text-center">
          <h2 className="font-display text-xl text-zinc-300 mb-2">{t.discover.startTitle}</h2>
          <p className="text-sm text-zinc-500">{t.discover.startHint}</p>
        </div>
      )}
    </div>
  );
}

function Result({ href, image, imageUrl, title, detail, meta, icon }: {
  href: string;
  image?: React.ReactNode;
  imageUrl?: string | null;
  title: string;
  detail?: string;
  meta: string;
  icon: React.ReactNode;
}) {
  return (
    <Link href={href}>
      <Card className="hover:border-neon-cyan/30 transition-all">
        <CardContent className="p-3 flex items-center gap-4">
          <div aria-hidden className={`flex w-16 shrink-0 items-center justify-center ${image ? "" : "h-16 overflow-hidden rounded-xl bg-zinc-800"}`}>
            {image ?? (imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <Music className="text-zinc-500" />
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold text-zinc-100">{title}</h3>
            {detail && <p className="truncate text-sm text-zinc-400">{detail}</p>}
            <div className="mt-1 flex items-center gap-1.5 text-sm text-zinc-400">
              {icon}
              <span className="truncate">{meta}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
