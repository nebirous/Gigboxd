import { fitHeading, posterText, type PosterEvent } from "@/lib/poster";
import { PIXEL_VIEW_BOX } from "@/lib/poster-pixel";
import { PosterImage } from "./poster-image";

/* Cartel 2:3. Las imágenes de Ticketmaster son apaisadas: se muestran enteras
   sobre su propio desenfoque en vez de recortarlas. Sin imagen, o si deja de
   cargar, queda el cartel tipográfico. Las medidas van en cqw (ancho del cartel)
   para que sea el mismo cartel a cualquier tamaño. */
export function Poster({ event, className = "" }: { event: PosterEvent; className?: string }) {
  const { heading, support, date, art } = posterText(event);
  const { palette, shapes } = art;
  const { size, height } = fitHeading(heading);
  const venue = event.venues;
  const photo = event.custom?.photoUrl;
  const image = photo ?? (event.custom?.scene ? null : event.image_url);

  return (
    <div
      role="img"
      aria-label={[event.title, date && `${date.days}/${date.year}`].filter(Boolean).join(", ")}
      title={event.title}
      className={`@container relative aspect-[2/3] overflow-hidden rounded-[4px] transition-shadow hover:ring-2 hover:ring-accent ${className}`}
    >
      <svg viewBox={PIXEL_VIEW_BOX} shapeRendering="crispEdges" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ background: palette.top }}>
        {shapes.map((shape, i) => <path key={i} d={shape.d} fill={shape.fill} />)}
      </svg>

      {/* At thumbnail size a name is unreadable, so only the date stays. */}
      <div className="absolute inset-x-0 top-0 hidden px-[8cqw] pt-[7cqw] @min-[60px]:block" style={{ color: palette.topInk }}>
        <div className="font-pixel leading-[0.88]" style={{ fontSize: `${size}cqw` }}>
          {heading.map((name, i) => (
            <p key={i} className={`wrap-anywhere ${i > 0 ? "mt-[0.2em]" : ""}`}>{name}</p>
          ))}
        </div>
        {/* Only when the heading leaves room above the drawing. */}
        {support.length > 0 && height < 26 && (
          <p className="mt-[3cqw] hidden font-pixel text-[8.5cqw] leading-[0.9] @min-[140px]:line-clamp-2">{support.join(", ")}</p>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 px-[8cqw] pb-[6cqw] font-pixel" style={{ color: palette.bottomInk }}>
        {date && (
          <p className="flex flex-col gap-x-[3cqw] whitespace-nowrap leading-[0.8] @min-[100px]:flex-row @min-[100px]:items-baseline">
            <span
              className="text-[length:var(--small)] @min-[100px]:text-[length:var(--large)]"
              style={{
                "--small": `${Math.min(34, 195 / date.days.length)}cqw`,
                "--large": `${Math.min(23, 145 / date.days.length)}cqw`,
              } as React.CSSProperties}
            >
              {date.days}
            </span>
            <span className="mt-[2cqw] text-[17cqw] @min-[100px]:mt-0 @min-[100px]:text-[12cqw]">{date.year}</span>
          </p>
        )}
        {venue && (
          <div className="mt-[3cqw] hidden text-[9.5cqw] leading-[0.9] @min-[100px]:block">
            <p className="truncate">{venue.city}</p>
            <p className="truncate">{venue.name}</p>
          </div>
        )}
      </div>

      {image && (
        <PosterImage src={image} fill={Boolean(photo)}>
          <div className="absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-black/90 via-black/60 to-transparent p-2 pt-6 @min-[60px]:block">
            <p className="line-clamp-3 font-display text-[13px] font-semibold leading-tight text-white">{event.title}</p>
            {date && <p className="mt-0.5 text-[11px] text-zinc-400">{date.year}</p>}
          </div>
        </PosterImage>
      )}
      <div className="pointer-events-none absolute inset-0 rounded-[4px] ring-1 ring-inset ring-white/10" />
    </div>
  );
}
