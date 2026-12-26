import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { exchangeCodeForSession: async () => ({ error: null }) } }),
}));

import { GET } from "./route";

describe("auth callback", () => {
  it.each(["/\\evil.test", "//evil.test", "https://evil.test"])("never leaves the site for next=%s", async (next) => {
    const url = `http://app.test/auth/callback?code=x&next=${encodeURIComponent(next)}`;

    const response = await GET(new NextRequest(url));

    expect(response.headers.get("location")).toBe("http://app.test/profile");
  });
});
