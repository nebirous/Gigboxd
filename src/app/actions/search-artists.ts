"use server";

import { containsFolded, fold } from "@/lib/fold";
import { createClient } from "@/utils/supabase/server";

export async function searchArtists(query: string) {
  if (!query || fold(query).length < 2) return [];

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("artists")
    .select("id, name, image_url")
    .like("search_name", containsFolded(query))
    .limit(5);

  if (error) {
    console.error("Error searching artists:", error);
    return [];
  }

  return data || [];
}
