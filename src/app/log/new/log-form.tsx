"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { EntryFields } from "@/components/log/entry-fields";
import { formatEventDate } from "@/lib/format";
import { statusesFor, type LogError, type LogStatus, type RatingArtist } from "@/lib/log-entry";
import type { EntryNotes } from "@/lib/types";
import { createLogEntry } from "./actions";

export interface SavedLog {
  status: LogStatus;
  rating: number | null;
  log_notes: EntryNotes;
  log_artist_ratings: { artist_id: string; rating: number }[];
}

export interface LoggedEvent {
  id: string;
  title: string;
  date: string;
  end_date: string | null;
  event_artists: { is_headliner: boolean | null; artists: RatingArtist | null }[];
  venues: { name: string; city: string } | null;
}

interface LogFormProps {
  event: LoggedEvent | null;
  today: string;
  saveError?: string;
  savedLog: SavedLog | null;
}

export function LogForm({ event, today, saveError, savedLog }: LogFormProps) {
  const { locale, t } = useI18n();

  if (!event) {
    return (
      <div className="min-h-[60dvh] flex flex-col items-center justify-center p-4 text-center">
        <h1 className="text-xl font-display font-semibold text-white mb-2">{t.log.noEvent}</h1>
        <p className="text-zinc-500 mb-6">{t.log.noEventHint}</p>
        <Link href="/discover">
          <Button variant="outline">{t.log.goSearch}</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-zinc-950 p-4 pt-8 text-zinc-200">
      <div className="max-w-xl mx-auto">
        <header className="mb-6">
          <h1 className="text-3xl font-display font-semibold text-white mb-1">{event.title}</h1>
          <p className="text-zinc-400">
            {[formatEventDate(event.date, locale, event.end_date), event.venues && `${event.venues.name}, ${event.venues.city}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </header>

        {saveError && (
          <p role="alert" className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {t.log.errors[saveError as LogError] ?? t.log.errors.generic}
          </p>
        )}

        <form action={createLogEntry} className="space-y-6 glass p-5 md:p-8 rounded-2xl border border-zinc-800/50">
          <input type="hidden" name="eventId" value={event.id} />
          <Fields event={event} statuses={statusesFor(event.date, today, event.end_date)} savedLog={savedLog} />
          <Submit />
        </form>
      </div>
    </div>
  );
}

function Fields({ event, statuses, savedLog }: { event: LoggedEvent; statuses: LogStatus[]; savedLog: SavedLog | null }) {
  // A plan saved before the night passed now asks what happened.
  const [status, setStatus] = useState<LogStatus>(
    savedLog && statuses.includes(savedLog.status) ? savedLog.status : statuses[0]
  );
  const [rating, setRating] = useState(savedLog?.rating ?? 0);
  const artists = event.event_artists.flatMap((link) => link.artists ? [{ ...link.artists, headliner: link.is_headliner }] : [])
    .sort((a, b) => Number(b.headliner) - Number(a.headliner) || a.name.localeCompare(b.name));

  return (
    <EntryFields
      artists={artists}
      savedRatings={savedLog?.log_artist_ratings}
      statuses={statuses}
      status={status}
      onStatusChange={setStatus}
      rating={rating}
      onRatingChange={setRating}
      defaultReview={savedLog?.log_notes?.body ?? ""}
    />
  );
}

function Submit() {
  const { pending } = useFormStatus();
  const { t } = useI18n();

  return (
    <Button variant="neon" type="submit" size="lg" disabled={pending} className="w-full">
      {pending ? t.log.saving : t.log.save}
    </Button>
  );
}
