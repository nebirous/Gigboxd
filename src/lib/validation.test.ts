import { describe, expect, it } from "vitest";
import { getSafeAuthDestination, isLongEnough } from "./auth";
import { isGeneratedUsername, readProfile, validateUsername } from "./profile-validation";

describe("account validation", () => {
  it("accepts and rejects usernames", () => {
    expect(validateUsername("  Nebi_1 ")).toBeNull();
    expect(validateUsername("ab")).not.toBeNull();
    expect(validateUsername("no spaces")).not.toBeNull();
  });

  it("limits the password length", () => {
    expect(isLongEnough("1234567")).toBe(false);
    expect(isLongEnough("12345678")).toBe(true);
  });

  it("cleans what the profile form sends", () => {
    const form = new FormData();
    form.set("username", " Ana_1 ");
    form.set("name", "  Ana   López ");
    form.set("bio", `${"x".repeat(158)}\r\ny`);

    expect(readProfile(form)).toEqual({
      profile: { username: "ana_1", full_name: "Ana López", location: null, bio: `${"x".repeat(158)}\ny`, is_public: true },
      errors: {},
    });

    form.set("username", "añá");
    form.set("bio", "x".repeat(161));
    form.set("private", "on");
    const { profile, errors } = readProfile(form);
    expect(errors).toEqual({ username: "usernameCharacters", bio: "tooLong" });
    expect(profile.is_public).toBe(false);
  });

  it("tells a provisional username from a chosen one", () => {
    expect(isGeneratedUsername("user_0123456789abcdef01")).toBe(true);
    expect(isGeneratedUsername("user_friendly")).toBe(false);
  });

  it("only redirects to local paths", () => {
    expect(getSafeAuthDestination("/diary?page=2")).toBe("/diary?page=2");
    for (const hostile of ["https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", null]) {
      expect(getSafeAuthDestination(hostile)).toBe("/profile");
    }
  });
});
