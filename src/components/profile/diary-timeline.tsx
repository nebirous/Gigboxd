import Link from "next/link";
import { Poster } from "@/components/ui/poster";
import { Rating } from "@/components/ui/rating";
import { artistNames, type Night } from "@/lib/diary";
import { formatEventDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";

/** One night on the line. Festivals get a bigger block. */
export function TimelineNight({ night, locale }: { night: Night; locale: Locale }) {
  const { events } = night;
  const names = artistNames(night);
  const heading = events.is_festival ? events.title : names.join(", ") || events.title;
  const detail = [heading === events.title ? null : events.title, events.venues?.name, events.venues?.city]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="relative pl-7">
      <span
        aria-hidden
        className={`absolute -left-px top-6 -translate-x-1/2 rounded-full bg-accent ring-4 ring-zinc-950 ${
          events.is_festival ? "h-4 w-4" : "h-2.5 w-2.5"
        }`}
      />
      <Link
        href={`/event/${events.id}`}
        className={`flex gap-4 rounded-xl border p-3 transition-colors hover:border-accent/50 ${
          events.is_festival ? "border-zinc-700 bg-zinc-900" : "border-zinc-800/60 bg-zinc-900/40"
        }`}
      >
        <Poster event={events} className={`shrink-0 self-start ${events.is_festival ? "w-24 sm:w-32" : "w-16 sm:w-24"}`} />
        <div className="min-w-0 flex-1">
          <time dateTime={events.date} className="text-xs font-semibold text-accent">
            {formatEventDate(events.date, locale, events.end_date)}
          </time>
          <h3 className="font-display text-lg font-semibold leading-tight text-white">{heading}</h3>
          {detail && <p className="mt-0.5 text-sm text-zinc-400">{detail}</p>}
          {night.rating !== null && (
            <div className="mt-1">
              <Rating value={night.rating} readonly size={14} />
            </div>
          )}
          {night.log_notes && <p className="mt-1 line-clamp-2 break-words text-sm text-zinc-300">{night.log_notes.body}</p>}
        </div>
      </Link>
    </li>
  );
}
