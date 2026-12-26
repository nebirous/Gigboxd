/* Cartel 2:3. Las imágenes de Ticketmaster son apaisadas: se muestran enteras
   sobre su propio desenfoque en vez de recortarlas. */
export function Poster({ event, className = "" }: {
  event: { title: string; date?: string; image_url?: string | null };
  className?: string;
}) {
  const year = event.date ? new Date(event.date).getFullYear() : null;
  return (
    <div title={event.title} className={`relative aspect-[2/3] overflow-hidden rounded-[4px] bg-zinc-900 ring-1 ring-inset ring-white/10 transition-shadow hover:ring-2 hover:ring-accent ${className}`}>
      {event.image_url && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={event.image_url} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-150 object-cover opacity-40 blur-xl" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={event.image_url} alt={event.title} className="absolute inset-x-0 top-[14%] w-full" />
        </>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-2 pt-6">
        <p className="line-clamp-3 font-display text-[13px] font-semibold leading-tight text-white">{event.title}</p>
        {year && <p className="mt-0.5 text-[11px] text-zinc-400">{year}</p>}
      </div>
      <div className="pointer-events-none absolute inset-0 rounded-[4px] ring-1 ring-inset ring-white/10" />
    </div>
  );
}
