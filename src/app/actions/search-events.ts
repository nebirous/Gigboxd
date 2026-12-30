"use server";

import { searchConcerts, type ConcertFilters } from "@/lib/search-concerts";
import { createClient } from "@/utils/supabase/server";

export async function findConcerts(filters: ConcertFilters) {
  return searchConcerts(await createClient(), filters);
}
