"use server";

import { containsFolded, fold } from "@/lib/fold";
import { createClient } from "@/utils/supabase/server";

export async function searchVenues(query: string) {
  if (!query || fold(query).length < 2) return [];

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("venues")
    .select("*")
    .like("search_name", containsFolded(query))
    .limit(5);

  if (error) {
    console.error("Error searching venues:", error);
    return [];
  }

  return data || [];
}
