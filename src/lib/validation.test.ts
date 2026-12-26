import { describe, expect, it } from "vitest";
import { getSafeAuthDestination, validatePassword } from "./auth";
import { validateBio, validateUsername } from "./profile-validation";

describe("account validation", () => {
  it("accepts and rejects usernames", () => {
    expect(validateUsername("  Nebi_1 ")).toBeNull();
    expect(validateUsername("ab")).not.toBeNull();
    expect(validateUsername("no spaces")).not.toBeNull();
  });

  it("limits bio and password length", () => {
    expect(validateBio("x".repeat(161))).not.toBeNull();
    expect(validatePassword("1234567")).not.toBeNull();
    expect(validatePassword("12345678")).toBeNull();
  });

  it("only redirects to local paths", () => {
    expect(getSafeAuthDestination("/diary?page=2")).toBe("/diary?page=2");
    for (const hostile of ["https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", null]) {
      expect(getSafeAuthDestination(hostile)).toBe("/profile");
    }
  });
});
