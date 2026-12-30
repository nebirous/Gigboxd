import type { PosterChoice } from "./entry-media";

export interface VenueSummary {
  id?: string;
  name: string;
  city: string;
  country: string;
}

export interface EventArtistLink {
  artist_id: string;
  is_headliner?: boolean;
  artists?: { id: string; name: string } | null;
}

export interface EventSummary {
  id: string;
  title: string;
  date: string;
  end_date?: string | null;
  image_url: string | null;
  is_festival: boolean;
  custom?: PosterChoice;
  venues?: VenueSummary | null;
  event_artists?: EventArtistLink[];
}

export interface ArtistSummary {
  id: string;
  disambiguation?: string | null;
  name: string;
  image_url: string | null;
}

export interface DiaryLog {
  id: string;
  event_id: string;
  status: "Attended" | "Going";
  rating: number | null;
  review_text: string | null;
  created_at: string;
  events: EventSummary | null;
}

/** An entry for a night already lived, with what a poster shelf needs. */
export type AttendedLog = Pick<DiaryLog, "id" | "event_id" | "rating" | "events">;
