"use client";

import { useI18n } from "@/components/i18n-provider";
import { Rating } from "@/components/ui/rating";
import type { LogStatus, RatingArtist } from "@/lib/log-entry";
import { ArtistRatings } from "./artist-ratings";

interface EntryFieldsProps {
  statuses: LogStatus[];
  status: LogStatus;
  onStatusChange: (status: LogStatus) => void;
  rating: number;
  onRatingChange: (rating: number) => void;
  defaultReview?: string;
  artists: RatingArtist[];
  savedRatings?: { artist_id: string; rating: number }[];
}

/** Attendance, rating and notes: the same in both ways of saving. */
export function EntryFields({
  statuses, status, onStatusChange, rating, onRatingChange, defaultReview, artists, savedRatings,
}: EntryFieldsProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="rating" value={status === "Attended" && rating ? rating : ""} />

      {statuses.length > 1 && (
        <div role="group" aria-label={t.log.status} className="flex gap-2">
          {statuses.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={status === option}
              onClick={() => onStatusChange(option)}
              className={`flex-1 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
                status === option ? "border-neon-cyan text-white" : "border-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              {option === "Attended" ? t.log.attended : t.log.going}
            </button>
          ))}
        </div>
      )}

      {status === "Attended" && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-semibold text-zinc-400">{t.log.rating}</span>
          <div className="flex flex-wrap items-center gap-3">
            {rating > 0 && (
              <button type="button" onClick={() => onRatingChange(0)} className="p-2 text-sm text-zinc-400 underline hover:text-white">
                {t.log.ratingClear}
              </button>
            )}
            <Rating value={rating} onChange={onRatingChange} size={32} />
          </div>
        </div>
      )}

      <ArtistRatings artists={artists} saved={savedRatings} active={status === "Attended"} />

      <label className="block space-y-2">
        <span className="text-sm font-semibold text-zinc-400">{t.log.review}</span>
        <span className="block text-xs text-zinc-500">{t.log.reviewPrivate}</span>
        <textarea
          name="reviewText"
          rows={4}
          defaultValue={defaultReview}
          placeholder={t.log.reviewPlaceholder}
          className="w-full resize-y rounded-lg border border-zinc-800 bg-zinc-900 p-3 text-sm text-white placeholder:text-zinc-600 focus:border-neon-cyan focus:outline-none focus:ring-1 focus:ring-neon-cyan"
        />
      </label>
    </div>
  );
}
