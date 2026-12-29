import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, pickLocale } from "./config";
import { dictionaries } from "./dictionaries";

export async function getI18n() {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = pickLocale(saved, (await headers()).get("accept-language"));
  return { locale, t: dictionaries[locale] };
}
