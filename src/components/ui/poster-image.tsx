"use client";

import { useState } from "react";

/** The picture covers the typographic poster, and steps aside if its address no longer works. */
export function PosterImage({ src, fill, children }: { src: string; fill?: boolean; children: React.ReactNode }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (failedSrc === src) return null;

  // The picture may have failed before React was listening.
  const check = (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0) setFailedSrc(src);
  };

  return (
    <div className="absolute inset-0 bg-zinc-900">
      {!fill && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 h-full w-full scale-150 object-cover opacity-40 blur-xl" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={check} src={src} alt="" onError={() => setFailedSrc(src)} className={fill ? "absolute inset-0 h-full w-full object-cover" : "absolute inset-x-0 top-[14%] w-full"} />
      {children}
    </div>
  );
}
