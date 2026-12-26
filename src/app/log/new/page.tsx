import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { LogForm, type SavedLog } from "./log-form";

interface LogNewPageProps {
  searchParams: Promise<{ eventId?: string; error?: string }>;
}

export default async function LogNewPage({ searchParams }: LogNewPageProps) {
  const { eventId, error } = await searchParams;
  let savedLog: SavedLog | null = null;

  if (eventId) {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getClaims();
    if (!auth?.claims) {
      redirect("/login");
    }

    const { data, error: readError } = await supabase
      .from("logs")
      .select("status, rating, review_text")
      .eq("user_id", auth.claims.sub)
      .eq("event_id", eventId)
      .maybeSingle();

    // An empty form here would overwrite the saved entry on submit.
    if (readError) {
      throw new Error("Could not load your saved log for this event.");
    }
    savedLog = data;
  }

  return <LogForm key={eventId} eventId={eventId} saveError={error} savedLog={savedLog} />;
}
