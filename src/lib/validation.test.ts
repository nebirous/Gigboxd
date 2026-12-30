import { describe, expect, it } from "vitest";
import { getSafeAuthDestination, isLongEnough } from "./auth";
import { validateBio, validateUsername } from "./profile-validation";

describe("account validation", () => {
  it("accepts and rejects usernames", () => {
    expect(validateUsername("  Nebi_1 ")).toBeNull();
    expect(validateUsername("ab")).not.toBeNull();
    expect(validateUsername("no spaces")).not.toBeNull();
  });

  it("limits bio and password length", () => {
    expect(validateBio("x".repeat(161))).not.toBeNull();
    expect(isLongEnough("1234567")).toBe(false);
    expect(isLongEnough("12345678")).toBe(true);
  });

  it("only redirects to local paths", () => {
    expect(getSafeAuthDestination("/diary?page=2")).toBe("/diary?page=2");
    for (const hostile of ["https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", null]) {
      expect(getSafeAuthDestination(hostile)).toBe("/profile");
    }
  });
});
