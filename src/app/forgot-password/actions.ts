"use server";

import { redirect } from "next/navigation";
import { getAuthCallbackUrl } from "@/lib/auth";
import { authUrl } from "@/lib/auth-messages";
import { createClient } from "@/utils/supabase/server";

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") || "").trim();

  if (!email) {
    redirect(authUrl("/forgot-password", { error: "email" }));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: await getAuthCallbackUrl("/reset-password"),
  });

  if (error) {
    console.error("Password reset request failed:", error);
  }

  // This response intentionally does not reveal whether the email exists.
  redirect(authUrl("/forgot-password", { message: "resetSent" }));
}
