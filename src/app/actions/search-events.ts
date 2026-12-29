"use server";

import { searchFutureEvents } from "@/lib/cache";
import { searchConcerts, type ConcertFilters } from "@/lib/search-concerts";
import { createClient } from "@/utils/supabase/server";

export async function findConcerts(filters: ConcertFilters) {
  if (filters.query.trim().length < 2) return [];

  // Upcoming dates are imported from the provider first; a failure there must not hide ours.
  if (filters.when === "upcoming") {
    await searchFutureEvents(filters.query.trim()).catch((error) => console.error("Provider search failed:", error));
  }

  return searchConcerts(await createClient(), filters);
}
