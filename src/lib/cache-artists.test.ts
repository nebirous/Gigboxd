import { describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ update: vi.fn(), upsert: vi.fn() }));
const typed = { id: "1", name: "liborno", mbid: null };

vi.mock("server-only", () => ({}));
vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => {
    const query = { select: () => query, ilike: () => query, limit: async () => ({ data: [typed] }) };
    return { from: () => query };
  },
}));
vi.mock("@/utils/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({ in: async () => ({ data: [] }) }),
      update: (values: unknown) => ({ eq: async (_: string, id: string) => db.update(id, values) }),
      upsert: (rows: unknown[]) => {
        db.upsert(rows);
        return { select: async () => ({ data: [{ ...typed, mbid: "m1" }] }) };
      },
    }),
  }),
}));
vi.mock("./api/musicbrainz", () => ({
  searchArtist: async () => [{ mbid: "m1", name: "Liborno", disambiguation: "ES" }],
}));

import { searchArtists } from "./cache";

describe("artist search", () => {
  it("links a band typed in by a user to MusicBrainz instead of duplicating it", async () => {
    const results = await searchArtists("liborno");

    expect(db.update).toHaveBeenCalledWith("1", { mbid: "m1", disambiguation: "ES" });
    expect(results).toHaveLength(1);
  });
});
