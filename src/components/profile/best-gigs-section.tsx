"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { removeBestGig } from "@/app/profile/[username]/actions";
import { useI18n } from "@/components/i18n-provider";
import { Poster } from "@/components/ui/poster";
import type { PosterEvent } from "@/lib/poster";
import type { AttendedLog } from "@/lib/types";
import { BestGigsModal } from "./best-gigs-modal";

const SLOTS = [0, 1, 2, 3, 4, 5];

export interface BestGigEntry {
  id: string;
  event_id: string;
  position: number;
  events: (PosterEvent & { id: string }) | null;
}

interface BestGigsSectionProps {
  bestGigs: BestGigEntry[];
  logs: AttendedLog[];
  isOwnProfile: boolean;
}

export function BestGigsSection({ bestGigs, logs, isOwnProfile }: BestGigsSectionProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [openSlot, setOpenSlot] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Six empty frames tell a visitor nothing.
  if (!isOwnProfile && bestGigs.length === 0) return null;

  const handleRemove = (bestGigId: string) => {
    setFailed(false);
    startTransition(async () => {
      const result = await removeBestGig(bestGigId).catch(() => ({ error: "generic" }));
      if ("error" in result) setFailed(true);
      else router.refresh();
    });
  };

  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between border-b border-zinc-800 pb-2">
        <h2 className="font-display text-xl font-semibold text-white">{t.profile.favourites}</h2>
        {isOwnProfile && (bestGigs.length > 0 || isEditing) && (
          <button type="button" onClick={() => setIsEditing(!isEditing)} className="-my-2 py-2 pl-3 text-sm text-zinc-400 hover:text-white">
            {isEditing ? t.profile.done : t.profile.editFavourites}
          </button>
        )}
      </div>

      {failed && <p role="alert" className="mb-3 text-sm text-red-300">{t.profile.favouriteError}</p>}

      <ul className="grid grid-cols-3 gap-3 md:grid-cols-6">
        {SLOTS.map((slot) => {
          const gig = bestGigs.find((entry) => entry.position === slot);

          if (gig?.events) {
            return (
              <li key={slot} className="relative">
                <Link href={`/event/${gig.events.id}`} className="block"><Poster event={gig.events} /></Link>
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => handleRemove(gig.id)}
                    disabled={isPending}
                    aria-label={t.profile.removeFavourite.replace("{title}", () => gig.events!.title)}
                    className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border border-zinc-600 bg-zinc-950 text-white hover:border-red-400 hover:text-red-300 disabled:opacity-50"
                  >
                    <X size={16} />
                  </button>
                )}
              </li>
            );
          }

          return isOwnProfile && (
            <li key={slot}>
              <button
                type="button"
                onClick={() => setOpenSlot(slot)}
                aria-label={t.profile.addFavourite.replace("{n}", String(slot + 1))}
                className="flex aspect-[2/3] w-full items-center justify-center rounded-[4px] border border-dashed border-zinc-700 text-zinc-500 hover:border-zinc-500 hover:text-white"
              >
                <Plus size={20} />
              </button>
            </li>
          );
        })}
      </ul>

      {openSlot !== null && (
        <BestGigsModal
          onClose={() => setOpenSlot(null)}
          position={openSlot}
          logs={logs.filter((log) => !bestGigs.some((gig) => gig.event_id === log.event_id))}
        />
      )}
    </section>
  );
}
