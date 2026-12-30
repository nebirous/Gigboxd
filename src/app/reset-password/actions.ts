"use server";

import { redirect } from "next/navigation";
import { isLongEnough } from "@/lib/auth";
import { authErrorCode, authUrl } from "@/lib/auth-messages";
import { createClient } from "@/utils/supabase/server";

export async function resetPassword(formData: FormData) {
  const password = String(formData.get("password") || "");
  const passwordConfirmation = String(formData.get("passwordConfirmation") || "");

  if (!isLongEnough(password)) {
    redirect(authUrl("/reset-password", { error: "shortPassword" }));
  }

  if (password !== passwordConfirmation) {
    redirect(authUrl("/reset-password", { error: "mismatch" }));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    // Anything that is not about the password itself means the link gave no valid session.
    const code = authErrorCode(error);
    redirect(authUrl("/reset-password", { error: code === "generic" ? "link" : code }));
  }

  redirect(authUrl("/login", { message: "passwordUpdated" }));
}
