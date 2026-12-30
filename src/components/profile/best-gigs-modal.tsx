"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { addBestGig } from "@/app/profile/[username]/actions";
import { useI18n } from "@/components/i18n-provider";
import { Poster } from "@/components/ui/poster";
import { Rating } from "@/components/ui/rating";
import { fold } from "@/lib/fold";
import { formatEventDate } from "@/lib/format";
import type { AttendedLog } from "@/lib/types";

interface BestGigsModalProps {
  onClose: () => void;
  position: number;
  logs: AttendedLog[];
}

export function BestGigsModal({ onClose, position, logs }: BestGigsModalProps) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [failed, setFailed] = useState(false);
  const [isPending, startTransition] = useTransition();

  // The browser's own dialog keeps the focus inside, closes with Escape and gives the focus back.
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    search.current?.focus();
  }, []);

  const wanted = fold(query);
  const shown = logs.filter(({ events }) =>
    [events?.title, events?.venues?.name, events?.venues?.city, ...(events?.event_artists ?? []).map((link) => link.artists?.name)]
      .some((text) => text && fold(text).includes(wanted))
  );

  const handleSelect = (eventId: string) => {
    setFailed(false);
    startTransition(async () => {
      const result = await addBestGig(eventId, position).catch(() => ({ error: "generic" }));
      if ("error" in result) {
        setFailed(true);
      } else {
        router.refresh();
        dialog.current?.close();
      }
    });
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      // The panel fills the dialog, so only the backdrop is the dialog itself.
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      aria-labelledby="favourite-title"
      className="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-200 backdrop:bg-black/80"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-start justify-between gap-3 p-5 pb-4">
          <div>
            <h2 id="favourite-title" className="font-display text-2xl font-semibold text-white">{t.profile.pickFavourite}</h2>
            <p className="mt-1 text-sm text-zinc-400">{t.profile.pickHint}</p>
          </div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={t.log.close} className="-mr-2 -mt-2 p-3 text-zinc-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="relative mx-5 mb-3">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            ref={search}
            type="search"
            placeholder={t.diary.search}
            aria-label={t.diary.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2.5 pl-10 pr-3 text-base text-white placeholder:text-zinc-500 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>

        {failed && <p role="alert" className="mx-5 mb-3 text-sm text-red-300">{t.profile.favouriteError}</p>}

        <ul aria-busy={isPending} className={`min-h-0 flex-1 overflow-y-auto border-t border-zinc-800 p-2 ${isPending ? "opacity-50" : ""}`}>
          {shown.map(({ id, rating, events: event }) => event && (
            <li key={id}>
              <button
                type="button"
                onClick={() => handleSelect(event.id)}
                disabled={isPending}
                className="flex w-full items-center gap-3 rounded-lg p-3 text-left hover:bg-zinc-900"
              >
                <span aria-hidden className="shrink-0"><Poster event={event} className="w-12" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-white">{event.title}</span>
                  <span className="block truncate text-sm text-zinc-400">
                    {[formatEventDate(event.date, locale, event.end_date), event.venues?.name, event.venues?.city].filter(Boolean).join(" · ")}
                  </span>
                  {rating != null && <span className="mt-1 flex"><Rating value={rating} readonly size={14} /></span>}
                </span>
              </button>
            </li>
          ))}
          {shown.length === 0 && (
            <li className="px-4 py-10 text-center text-zinc-400">{logs.length ? t.profile.noMatches : t.profile.nothingToPick}</li>
          )}
        </ul>
      </div>
    </dialog>
  );
}
