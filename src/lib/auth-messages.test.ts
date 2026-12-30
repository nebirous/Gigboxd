import { describe, expect, it } from "vitest";
import { authErrorCode, authUrl, errorText, messageText } from "./auth-messages";
import { dictionaries } from "./i18n/dictionaries";

describe("auth messages", () => {
  it("explains known failures and stays vague about the rest", () => {
    expect(authErrorCode({ code: "invalid_credentials" })).toBe("credentials");
    expect(authErrorCode({ code: "something_new" })).toBe("generic");
    expect(authErrorCode({})).toBe("generic");
  });

  it("never shows text taken from the address", () => {
    const { es } = dictionaries;
    for (const hostile of ["Llama al 900 123 456", "constructor", "__proto__"]) {
      expect(errorText(es, hostile)).toBe(es.auth.errors.generic);
      expect(messageText(es, hostile)).toBeNull();
    }
    expect(errorText(es, undefined)).toBeNull();
  });

  it("speaks the visitor's language", () => {
    expect(errorText(dictionaries.es, "mismatch")).toBe("Las contraseñas no coinciden.");
    expect(messageText(dictionaries.en, "passwordUpdated")).toBe("Password changed. You can log in now.");
  });

  it("keeps the destination intact", () => {
    const url = new URL(authUrl("/login", { error: "credentials", next: "/log/new?eventId=1&a=b" }), "http://app.test");
    expect(url.searchParams.get("next")).toBe("/log/new?eventId=1&a=b");
    expect([...url.searchParams.keys()]).toEqual(["error", "next"]);
  });
});
