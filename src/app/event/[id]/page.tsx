import { Poster } from "@/components/ui/poster";
import { notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { ArrowLeft, MapPin, Calendar, CheckCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface EventPageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
}

export default async function EventPage({ params, searchParams }: EventPageProps) {
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();

  // 1. Fetch event from DB
  const { data: event } = await supabase
    .from("events")
    .select("*, venues(*)")
    .eq("id", id)
    .single();

  if (!event) {
    notFound();
  }

  const isFuture = new Date(event.date) >= new Date();
  const venue = event.venues;
  const location = venue?.city
    ? `${venue.name}, ${venue.city}${venue.country ? `, ${venue.country}` : ""}`
    : venue?.name || "Unknown Venue";

  const date = new Date(event.date);
  const kind = event.is_festival ? "festival" : "concert";

  return (
    <div className="min-h-screen pb-20">
      {/* Backdrop que se funde con el fondo */}
      <div className="relative h-72 w-full overflow-hidden md:h-96">
        {event.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={event.image_url} alt="" aria-hidden className="mx-auto h-full w-full max-w-6xl object-cover opacity-55" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,var(--background)_75%)]" />
      </div>

      <div className="relative mx-auto -mt-24 max-w-5xl px-4 sm:px-6">
        {error && (
          <div role="alert" className="mb-6 rounded-md border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            We couldn’t save your log. Please check the details and try again.
          </div>
        )}
        <div className="grid grid-cols-[110px_1fr] gap-5 md:grid-cols-[200px_1fr_220px] md:gap-8">
          <Poster event={event} className="self-start shadow-2xl shadow-black" />

          <div>
            <h1 className="font-display text-3xl font-semibold leading-tight text-white md:text-4xl">
              {event.title} <span className="text-xl font-normal text-zinc-500">{date.getFullYear()}</span>
            </h1>
            <p className="mt-3 flex items-center gap-2 text-zinc-300">
              <Calendar className="h-4 w-4 text-zinc-500" />
              {date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
              {isFuture && <span className="text-accent">· Upcoming</span>}
              {event.is_festival && <span className="text-neon-green">· Festival</span>}
            </p>
            <p className="mt-1 flex items-center gap-2 text-zinc-300">
              <MapPin className="h-4 w-4 text-zinc-500" />
              {location}
            </p>
          </div>

          <aside className="col-span-2 self-start md:col-span-1">
            <div className="rounded-md border border-zinc-800 bg-zinc-900 p-4 text-center">
              <p className="mb-3 text-sm text-zinc-400">Were you there?</p>
              <Link href={`/log/new?eventId=${event.id}`}>
                <Button variant="neon" className="w-full">
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Log this {kind}
                </Button>
              </Link>
            </div>
            <Link href="/discover" className="mt-3 flex items-center justify-center gap-1.5 text-sm text-zinc-500 hover:text-white">
              <ArrowLeft size={14} /> Back to Discover
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
