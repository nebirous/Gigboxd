import { describe, expect, it } from "vitest";
import { pickLocale } from "./config";

describe("pickLocale", () => {
  it("keeps the saved choice", () => {
    expect(pickLocale("en", "es-ES")).toBe("en");
  });

  it("follows the browser's preference order", () => {
    expect(pickLocale(undefined, "fr-FR,es;q=0.5,en;q=0.8")).toBe("en");
  });

  it("falls back to Spanish", () => {
    expect(pickLocale("xx", null)).toBe("es");
  });
});
