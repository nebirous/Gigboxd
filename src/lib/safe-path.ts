const FALLBACK = "/profile";
const BASE = "http://local.invalid";

/** Returns `value` only if a browser would keep it on the current site. */
export function toLocalPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return FALLBACK;

  // URL parsing treats "\" as "/" and drops tabs/newlines, so compare the parsed origin.
  const url = new URL(value, BASE);
  if (url.origin !== BASE || url.pathname.startsWith("//")) return FALLBACK;

  return value;
}
