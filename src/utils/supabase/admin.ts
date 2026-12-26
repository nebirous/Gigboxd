import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Client for writing the shared catalogue. It bypasses RLS: never use it for user data.
 * Returns null when SUPABASE_SECRET_KEY is not configured.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;

  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
