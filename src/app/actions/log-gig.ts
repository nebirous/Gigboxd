"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";

export async function logGig(formData: FormData) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return { error: "You must be logged in to log a gig." };
  }

  // Event inputs
  const title = formData.get("title") as string;
  const date = formData.get("date") as string;
  const imageUrl = formData.get("imageUrl") as string | null;

  // Venue inputs
  const venueName = formData.get("venueName") as string;
  const venueCity = formData.get("venueCity") as string;
  const venueCountry = formData.get("venueCountry") as string;

  // Log inputs
  const status = formData.get("status") as string || "Attended"; // 'Attended' or 'Going'
  const ratingStr = formData.get("rating") as string;
  const rating = (status === "Going" || !ratingStr) ? null : parseFloat(ratingStr);
  const reviewText = formData.get("reviewText") as string | null;

  // Bands input (JSON stringified array from the frontend)
  const bandsStr = formData.get("bands") as string;
  let bands: { name: string; isHeadliner: boolean }[] = [];
  try {
    if (bandsStr) {
      bands = JSON.parse(bandsStr);
    }
  } catch (e) {
    console.error("Failed to parse bands", e);
  }

  if (!title || !date || !venueName || !venueCity || !venueCountry) {
    return { error: "Missing required fields." };
  }

  if (!["Attended", "Going"].includes(status)) {
    return { error: "Choose a valid attendance status." };
  }

  if (rating !== null && (!Number.isFinite(rating) || rating < 1 || rating > 5)) {
    return { error: "Ratings must be between 1 and 5 stars." };
  }

  // One transaction in the database: venue, event, log and bands, or nothing.
  const { error } = await supabase.rpc("log_gig", {
    p_title: title,
    p_date: date,
    p_image_url: imageUrl || null,
    p_venue_name: venueName,
    p_venue_city: venueCity,
    p_venue_country: venueCountry,
    p_status: status,
    p_rating: rating,
    p_review: reviewText || null,
    p_bands: bands,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "You have already logged this specific entry." };
    }
    console.error("Action Error logGig:", error);
    return { error: error.message || "An unexpected error occurred." };
  }

  revalidatePath("/profile/[username]", "page");
  revalidatePath("/diary");
  return { success: true };
}
