"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Rating } from "@/components/ui/rating";
import type { RatingArtist } from "@/lib/log-entry";

interface Props {
  artists: RatingArtist[];
  saved?: { artist_id: string; rating: number }[];
  active: boolean;
}

const fold = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export function ArtistRatings({ artists, saved = [], active }: Props) {
  const { t } = useI18n();
  const [scores, setScores] = useState(() => new Map(saved.map(({ artist_id, rating }) => [artist_id, rating])));
  const [query, setQuery] = useState("");
  if (!active || artists.length < 2) return null;

  function change(id: string, value: number) {
    const next = new Map(scores);
    if (value) next.set(id, value);
    else next.delete(id);
    setScores(next);
  }

  // Keep scores hidden by the search, but drop artists removed from the manual form.
  const rated = artists.filter(({ id }) => scores.has(id));
  const values = Object.fromEntries(rated.map(({ id }) => [id, scores.get(id)]));
  const searchable = artists.length > 6;
  const needle = searchable ? fold(query) : "";
  const visible = artists.filter(({ name }) => fold(name).includes(needle));

  return (
    <details className="rounded-lg border border-zinc-800 bg-zinc-950/50 text-sm">
      <summary className="cursor-pointer rounded-lg px-3 py-3 font-semibold text-zinc-200 marker:text-accent focus-visible:outline-accent">
        {t.log.rateArtists}
        {rated.length > 0 && <span className="ml-2 text-accent">{rated.length}/{artists.length}</span>}
      </summary>
      <input type="hidden" name="artistRatings" value={JSON.stringify(values)} />
      <div className="space-y-2 px-3 pb-2">
        <p className="text-zinc-400">{t.log.artistHint}</p>
        {searchable && (
          <input
            type="search"
            aria-label={t.log.findArtist}
            placeholder={t.log.findArtist}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-white placeholder:text-zinc-400 focus:border-accent focus:outline-none"
          />
        )}
        {visible.length === 0 && <p role="status">{t.discover.noResults.replace("{query}", query)}</p>}
        <ul className="max-h-[45dvh] divide-y divide-zinc-800 overflow-y-auto">
          {visible.map(({ id, name }) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 py-2">
              <span className="min-w-0 flex-1 basis-32 wrap-anywhere font-medium text-white">{name}</span>
              <div className="flex items-center gap-1">
                <Rating
                  label={t.log.rateArtist.replace("{artist}", name)}
                  value={scores.get(id) ?? 0}
                  onChange={(value) => change(id, value)}
                  size={28}
                />
                <button
                  type="button"
                  aria-label={t.log.clearArtist.replace("{artist}", name)}
                  disabled={!scores.has(id)}
                  onClick={() => change(id, 0)}
                  className="rounded p-2 text-zinc-400 hover:text-white focus-visible:outline-accent disabled:invisible"
                >
                  <X size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
