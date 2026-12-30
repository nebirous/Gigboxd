import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { artistConcerts } from "./artist-concerts";

const GOYA = { id: "goya", name: "Goya" };
const event = (id: string, title: string, date: string, extra = {}) =>
  ({ id, title, date, end_date: null, setlist_fm_id: null, event_artists: [], ...extra });
const lineup = (...names: string[]) => ({ event_artists: names.map((name) => ({ artists: { id: name, name } })) });

function client(linked: unknown[], titled: unknown[], error: Error | null = null) {
  const query = (data: unknown[]) => {
    const self = { eq: () => self, ilike: () => self, order: () => self, limit: async () => ({ data, error }) };
    return self;
  };
  return { from: () => ({ select: (columns: string) => query(columns.includes("!inner") ? linked : titled) }) } as unknown as SupabaseClient;
}

const ids = (events: { id: string }[]) => events.map(({ id }) => id);

describe("an artist's concerts", () => {
  it("finds nights called something else and sorts each list by what is closest", async () => {
    const db = client([
      event("fest", "SonicBlast", "2026-08-05", { end_date: "2026-08-08", ...lineup("goya") }),
      event("later", "Tour 2", "2027-01-01", lineup("goya")),
      event("old", "Tour", "2020-01-01", lineup("goya")),
      event("recent", "Tour", "2025-01-01", lineup("goya")),
    ], []);

    // The festival has begun but is not over.
    const { upcoming, past } = await artistConcerts(db, GOYA, "2026-08-07");

    expect(ids(upcoming)).toEqual(["fest", "later"]);
    expect(ids(past)).toEqual(["recent", "old"]);
  });

  it("only trusts a title when it really names the artist", async () => {
    const db = client([], [
      event("yes", "GOYA + invitados", "2020-01-01"),
      event("import", "Goya at Sala X", "2020-01-02", { setlist_fm_id: "1" }),
      event("inside", "Goyarrola", "2020-01-03"),
      event("venue", "Vetusta Morla at Teatro Goya", "2020-01-04", { setlist_fm_id: "2" }),
      event("other", "Noche Goya", "2020-01-05", lineup("Otra banda")),
    ]);

    expect(ids((await artistConcerts(db, GOYA, "2026-01-01")).past)).toEqual(["import", "yes"]);
  });

  it("does not repeat a night that was also imported", async () => {
    const db = client(
      [event("mine", "Gira", "2020-01-01", lineup("goya"))],
      [event("import", "Goya at Sala X", "2020-01-01", { setlist_fm_id: "1" })],
    );

    expect(ids((await artistConcerts(db, GOYA, "2026-01-01")).past)).toEqual(["mine"]);
  });

  it("reports a failure instead of an empty history", async () => {
    await expect(artistConcerts(client([], [], new Error("down")), GOYA, "2026-01-01")).rejects.toThrow("down");
  });
});
