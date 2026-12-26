import { afterEach, describe, expect, it, vi } from "vitest";

const userClient = vi.hoisted(() => ({ writes: vi.fn() }));
const external = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => {
    const query = {
      select: () => query,
      ilike: () => query,
      limit: async () => ({ data: [{ id: "local" }] }),
      upsert: userClient.writes,
      insert: userClient.writes,
    };
    return { from: () => query };
  },
}));
vi.mock("./api/musicbrainz", () => ({ searchArtist: external }));

import { searchArtists } from "./cache";

afterEach(() => vi.unstubAllEnvs());

describe("catalogue cache without a server secret key", () => {
  it("serves local results and never writes with the visitor's session", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    external.mockResolvedValue([{ mbid: "x", name: "New", disambiguation: null }]);

    expect(await searchArtists("new")).toEqual([{ id: "local" }]);
    expect(userClient.writes).not.toHaveBeenCalled();
  });
});
