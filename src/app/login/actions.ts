"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getAuthCallbackUrl, getSafeAuthDestination, isLongEnough } from "@/lib/auth";
import { authErrorCode, authUrl } from "@/lib/auth-messages";

export async function login(formData: FormData) {
  const supabase = await createClient();
  const nextPath = getSafeAuthDestination(formData.get("next"));

  const data = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const { error } = await supabase.auth.signInWithPassword(data);

  if (error) {
    redirect(authUrl("/login", { error: authErrorCode(error), next: nextPath }));
  }

  revalidatePath("/", "layout");
  redirect(nextPath);
}

export async function signup(formData: FormData) {
  const supabase = await createClient();
  const nextPath = getSafeAuthDestination(formData.get("next"));
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const passwordConfirmation = String(formData.get("passwordConfirmation") || "");

  if (!email) {
    redirect(authUrl("/signup", { error: "email", next: nextPath }));
  }

  if (!isLongEnough(password)) {
    redirect(authUrl("/signup", { error: "shortPassword", next: nextPath }));
  }

  if (password !== passwordConfirmation) {
    redirect(authUrl("/signup", { error: "mismatch", next: nextPath }));
  }

  const data = {
    email,
    password,
  };

  const { data: signUpData, error } = await supabase.auth.signUp({
    ...data,
    options: {
      emailRedirectTo: await getAuthCallbackUrl(nextPath),
    },
  });

  if (error) {
    redirect(authUrl("/signup", { error: authErrorCode(error), next: nextPath }));
  }

  revalidatePath("/", "layout");
  if (!signUpData.session) {
    redirect(authUrl("/login", { message: "checkEmail", next: nextPath }));
  }

  redirect(nextPath);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
