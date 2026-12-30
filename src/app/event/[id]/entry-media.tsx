"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2 } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Poster } from "@/components/ui/poster";
import { MAX_PHOTOS, PHOTO_BUCKET, photoPath, type EntryPhoto, type PosterChoice } from "@/lib/entry-media";
import type { PosterEvent } from "@/lib/poster";
import { THEMES } from "@/lib/poster-pixel";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { createClient } from "@/utils/supabase/client";
import { deletePhoto, setPoster } from "./actions";

interface EntryMediaProps {
  event: PosterEvent & { id: string };
  userId: string;
  photos: EntryPhoto[];
  choice: PosterChoice | null;
}

type Problem = "limit" | "format" | "generic";

export function EntryMedia({ event, userId, photos, choice }: EntryMediaProps) {
  return (
    <div className="mt-10 grid gap-8">
      <Photos eventId={event.id} userId={userId} photos={photos} />
      <PosterPicker event={event} photos={photos} choice={choice} />
    </div>
  );
}

function Photos({ eventId, userId, photos }: { eventId: string; userId: string; photos: EntryPhoto[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const room = MAX_PHOTOS - photos.length;

  async function upload(files: File[]) {
    setProblem(files.length > room ? "limit" : null);
    const accepted = files.slice(0, Math.max(0, room));
    const supabase = createClient();
    for (const [done, file] of accepted.entries()) {
      setProgress({ done, total: accepted.length });
      let blob: Blob;
      try {
        blob = await shrinkPhoto(file);
      } catch {
        setProblem("format");
        continue;
      }
      // The row reserves the place; storage only accepts files that have one.
      const { data, error } = await supabase.from("log_photos")
        .insert({ user_id: userId, event_id: eventId }).select("id").single();
      if (error) {
        setProblem(error.message.includes("photo_limit") ? "limit" : "generic");
        break;
      }
      const { error: uploadError } = await supabase.storage.from(PHOTO_BUCKET)
        .upload(photoPath(userId, eventId, data.id), blob, { contentType: "image/jpeg" });
      if (uploadError) {
        await supabase.from("log_photos").delete().eq("user_id", userId).eq("event_id", eventId).eq("id", data.id);
        setProblem("generic");
        break;
      }
    }
    setProgress(null);
    router.refresh();
  }

  function remove(id: string) {
    startDelete(async () => {
      const { ok } = await deletePhoto(eventId, id);
      setProblem(ok ? null : "generic");
      setConfirming(null);
    });
  }

  return (
    <section aria-labelledby="photos-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="photos-title" className="font-display text-xl font-semibold text-white">{t.media.photos}</h2>
          <p className="text-sm text-zinc-400">{t.media.private}</p>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = ""; // The same photo can be tried again.
            if (files.length) void upload(files);
          }}
        />
        <Button type="button" variant="secondary" disabled={progress !== null || room <= 0} onClick={() => input.current?.click()}>
          <ImagePlus size={16} className="mr-2" />
          {t.media.addPhotos}
        </Button>
      </div>

      <p role="status" className="text-sm text-zinc-300">
        {progress && t.media.uploading.replace("{n}", String(progress.done + 1)).replace("{total}", String(progress.total))}
      </p>
      {problem && <p role="alert" className="mb-3 text-sm text-red-300">{t.media.errors[problem].replace("{max}", String(MAX_PHOTOS))}</p>}

      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {photos.map((photo, i) => {
            const name = t.media.photo.replace("{n}", String(i + 1));
            return (
              <li key={photo.id} className="relative aspect-square overflow-hidden rounded-md bg-zinc-900">
                {photo.url ? (
                  <a href={photo.url} target="_blank" rel="noreferrer" aria-label={name}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </a>
                ) : (
                  <p className="p-2 text-xs text-zinc-400">{t.media.missing}</p>
                )}
                {confirming === photo.id ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/80 text-sm">
                    <button type="button" autoFocus disabled={isDeleting} onClick={() => remove(photo.id)} className="rounded bg-red-600 px-3 py-1.5 font-semibold text-white">
                      {isDeleting ? t.event.deleting : t.event.confirm}
                    </button>
                    <button type="button" onClick={() => setConfirming(null)} className="px-3 py-1.5 text-zinc-200 underline">{t.event.cancel}</button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`${t.event.confirm}: ${name}`}
                    onClick={() => setConfirming(photo.id)}
                    className="absolute right-1 top-1 rounded-full bg-black/70 p-2 text-zinc-200 hover:text-white"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function PosterPicker({ event, photos, choice }: Omit<EntryMediaProps, "userId">) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();
  const [current, setCurrent] = useOptimistic(choice);

  function choose(next: PosterChoice | null) {
    startTransition(async () => {
      setCurrent(next);
      const { ok } = await setPoster(event.id, next && { scene: next.scene, photoId: next.photoId });
      setFailed(!ok);
    });
  }

  const option = (key: string, label: string, custom: PosterChoice | null, selected: boolean) => (
    <li key={key}>
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => choose(custom)}
        className={`block w-full rounded-md p-1 text-left ${selected ? "bg-accent/15 ring-2 ring-accent" : "hover:bg-zinc-900"}`}
      >
        <span aria-hidden className="block">
          <Poster event={{ ...event, custom }} />
        </span>
        <span className="mt-1 block truncate text-xs text-zinc-300">{label}</span>
      </button>
    </li>
  );
  const listClass = "grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7";

  return (
    <section aria-labelledby="poster-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="poster-title" className="font-display text-xl font-semibold text-white">{t.media.poster}</h2>
          <p className="text-sm text-zinc-400">{t.media.posterHint}</p>
        </div>
        <Button type="button" variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? t.log.close : t.media.changePoster}
        </Button>
      </div>
      {failed && <p role="alert" className="mb-3 text-sm text-red-300">{t.media.errors.generic}</p>}

      {open && (
        <div className="space-y-5">
          <ul className={listClass}>
            {option("auto", t.media.automatic, null, !current)}
            {photos.map((photo, i) => photo.url && option(
              photo.id, t.media.photo.replace("{n}", String(i + 1)),
              { scene: null, photoId: photo.id, photoUrl: photo.url }, current?.photoId === photo.id,
            ))}
          </ul>
          {THEMES.map(({ theme, scenes }) => (
            <div key={theme}>
              <h3 className="mb-2 text-sm font-semibold text-zinc-400">{t.media.themes[theme]}</h3>
              <ul className={listClass}>
                {Object.keys(scenes).map((name) => option(
                  name, t.media.scenes[name as keyof typeof t.media.scenes],
                  { scene: name, photoId: null }, current?.scene === name,
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
