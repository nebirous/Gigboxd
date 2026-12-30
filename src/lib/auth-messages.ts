import type { Dictionary } from "@/lib/i18n/dictionaries";

/** Auth pages receive a code in the address, never a sentence: nobody can make them say something else. */
export type AuthErrorCode = keyof Dictionary["auth"]["errors"];
export type AuthMessageCode = keyof Dictionary["auth"]["messages"];

const SUPABASE_ERRORS: Record<string, AuthErrorCode> = {
  invalid_credentials: "credentials",
  email_not_confirmed: "unconfirmed",
  email_address_invalid: "email",
  validation_failed: "email",
  weak_password: "weakPassword",
  same_password: "samePassword",
  user_already_exists: "exists",
  email_exists: "exists",
  over_email_send_rate_limit: "tooMany",
  over_request_rate_limit: "tooMany",
};

export const authErrorCode = (error: { code?: string }): AuthErrorCode => SUPABASE_ERRORS[error.code ?? ""] ?? "generic";

export function authUrl(path: string, params: { error?: AuthErrorCode; message?: AuthMessageCode; next?: string }) {
  return `${path}?${new URLSearchParams(params)}`;
}

export const errorText = (t: Dictionary, code: string | undefined) =>
  code ? (Object.hasOwn(t.auth.errors, code) ? t.auth.errors[code as AuthErrorCode] : t.auth.errors.generic) : null;

export const messageText = (t: Dictionary, code: string | undefined) =>
  code && Object.hasOwn(t.auth.messages, code) ? t.auth.messages[code as AuthMessageCode] : null;
