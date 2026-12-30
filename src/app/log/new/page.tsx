import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { today } from "@/lib/format";
import { LogForm, type LoggedEvent, type SavedLog } from "./log-form";

interface LogNewPageProps {
  searchParams: Promise<{ eventId?: string; error?: string }>;
}

export default async function LogNewPage({ searchParams }: LogNewPageProps) {
  const { eventId, error } = await searchParams;
  let savedLog: SavedLog | null = null;
  let event: LoggedEvent | null = null;

  if (eventId) {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getClaims();
    if (!auth?.claims) {
      redirect("/login");
    }

    const [saved, found] = await Promise.all([
      supabase.from("logs")
        .select("status, rating, log_notes ( body ), log_artist_ratings ( artist_id, rating )")
        .eq("user_id", auth.claims.sub).eq("event_id", eventId).maybeSingle(),
      supabase.from("events")
        .select("id, title, date, end_date, venues ( name, city ), event_artists ( is_headliner, artists ( id, name ) )")
        .eq("id", eventId).maybeSingle(),
    ]);

    // An empty form here would overwrite the saved entry on submit.
    if (saved.error || found.error) {
      throw new Error("Could not load your saved log for this event.");
    }
    savedLog = saved.data as unknown as SavedLog | null;
    event = found.data as LoggedEvent | null;
  }

  return <LogForm key={eventId} event={event} today={today()} saveError={error} savedLog={savedLog} />;
}
