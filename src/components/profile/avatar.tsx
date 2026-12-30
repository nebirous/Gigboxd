import { User } from "lucide-react";

/** Decorative: the name is always next to it. */
export function Avatar({ url }: { url: string | null }) {
  return (
    <div className="flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-zinc-700 bg-zinc-800 text-zinc-500">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <User size={40} aria-hidden />}
    </div>
  );
}
