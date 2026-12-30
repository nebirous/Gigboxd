"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, Plus, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { ArtistAutocomplete } from "./ui/artist-autocomplete";
import { EventAutocomplete } from "./ui/event-autocomplete";
import { VenueAutocomplete } from "./ui/venue-autocomplete";
import { DateInput } from "./ui/date-input";
import { EntryFields } from "./log/entry-fields";
import { useI18n } from "./i18n-provider";
import { logGig } from "@/app/actions/log-gig";
import { today } from "@/lib/format";
import { manualLineup, statusesFor, type LogError, type LogStatus } from "@/lib/log-entry";

interface LogGigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const inputClass =
  "w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-neon-cyan focus:outline-none focus:ring-1 focus:ring-neon-cyan";

export function LogGigModal({ isOpen, onClose }: LogGigModalProps) {
  // Mounted only while open, so every opening starts clean.
  return isOpen ? <LogGigDialog onClose={onClose} /> : null;
}

function LogGigDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<LogError | null>(null);
  const [search, setSearch] = useState("");
  const [bands, setBands] = useState([{ name: "", isHeadliner: true }]);
  const [date, setDate] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueCity, setVenueCity] = useState("");
  const [venueCountry, setVenueCountry] = useState("España");
  const [chosenStatus, setStatus] = useState<LogStatus>("Attended");
  const [rating, setRating] = useState(0);

  const statuses: LogStatus[] = date ? statusesFor(date, today()) : ["Attended", "Going"];
  const status = statuses.includes(chosenStatus) ? chosenStatus : statuses[0];

  const updateBand = (index: number, change: Partial<(typeof bands)[number]>) =>
    setBands(bands.map((band, i) => (i === index ? { ...band, ...change } : band)));

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  // Submitting by hand keeps what was typed if the server refuses it.
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isPending) return;
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await logGig(formData).catch(() => ({ error: "generic" as const }));
      if ("error" in result) {
        setError(result.error);
      } else {
        onClose();
        router.push(`/event/${result.eventId}`);
        router.refresh();
      }
    });
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="log-gig-title"
        className="custom-scrollbar max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="log-gig-title" className="font-display text-2xl font-semibold text-white">{t.log.title}</h2>
            <p className="mt-1 text-sm text-zinc-400">{t.log.subtitle}</p>
          </div>
          <button onClick={onClose} aria-label={t.log.close} className="-mr-2 -mt-2 p-3 text-zinc-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {/* A night we already know is saved from its own form, which shows any earlier entry. */}
        <EventAutocomplete
          placeholder={t.log.find}
          value={search}
          onChange={setSearch}
          onSelect={(event) => {
            onClose();
            router.push(`/log/new?eventId=${event.id}`);
          }}
          className={`${inputClass} pl-10`}
        />

        <p className="my-4 text-xs font-bold uppercase tracking-widest text-zinc-500">{t.log.or}</p>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <input type="hidden" name="bands" value={JSON.stringify(bands)} />
          <input type="hidden" name="venueName" value={venueName} />

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold text-zinc-400">{t.log.artists}</legend>
            {bands.map((band, index) => (
              <div key={index} className="flex items-center gap-2">
                <ArtistAutocomplete
                  placeholder={index === 0 ? t.log.artist : t.log.supportArtist}
                  value={band.name}
                  onChange={(name) => updateBand(index, { name })}
                  className={inputClass}
                />
                {index > 0 && (
                  <>
                    <label className="flex shrink-0 items-center gap-1.5 text-xs text-zinc-400">
                      <input
                        type="checkbox"
                        checked={band.isHeadliner}
                        onChange={(e) => updateBand(index, { isHeadliner: e.target.checked })}
                        className="accent-neon-cyan"
                      />
                      {t.log.headliner}
                    </label>
                    <button
                      type="button"
                      aria-label={t.log.removeArtist}
                      onClick={() => setBands(bands.filter((_, i) => i !== index))}
                      className="p-1 text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            ))}
            {bands.length < 5 && (
              <button
                type="button"
                onClick={() => setBands([...bands, { name: "", isHeadliner: false }])}
                className="flex items-center gap-1 text-sm font-semibold text-neon-cyan hover:text-white"
              >
                <Plus size={14} /> {t.log.addArtist}
              </button>
            )}
          </fieldset>

          <div className="space-y-2">
            <span className="text-sm font-semibold text-zinc-400">{t.log.date}</span>
            <DateInput name="date" value={date} onChange={setDate} className={inputClass} />
          </div>

          <VenueAutocomplete
            placeholder={t.log.venue}
            value={venueName}
            onChange={setVenueName}
            onSelect={(venue) => {
              setVenueName(venue.name);
              setVenueCity(venue.city);
              setVenueCountry(venue.country);
            }}
            className={inputClass}
          />
          <div className="flex gap-2">
            <input name="venueCity" value={venueCity} onChange={(e) => setVenueCity(e.target.value)} placeholder={t.log.city} aria-label={t.log.city} className={inputClass} />
            <input name="venueCountry" value={venueCountry} onChange={(e) => setVenueCountry(e.target.value)} placeholder={t.log.country} aria-label={t.log.country} className={inputClass} />
          </div>

          <details className="text-sm">
            <summary className="cursor-pointer text-zinc-400 hover:text-white">{t.log.more}</summary>
            <div className="mt-2 space-y-2">
              <input name="title" placeholder={t.log.tour} aria-label={t.log.tour} className={inputClass} />
              <input type="url" name="imageUrl" placeholder={t.log.image} aria-label={t.log.image} className={inputClass} />
            </div>
          </details>

          <EntryFields
            artists={manualLineup(bands)}
            statuses={statuses}
            status={status}
            onStatusChange={setStatus}
            rating={rating}
            onRatingChange={setRating}
          />

          {error && (
            <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              {t.log.errors[error]}
            </p>
          )}

          <Button type="submit" variant="neon" disabled={isPending} className="w-full">
            {isPending ? t.log.saving : t.log.save}
          </Button>
        </form>
      </div>
    </div>
  );
}
