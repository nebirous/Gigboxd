import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { fold } from "./fold";
import { searchConcerts } from "./search-concerts";

type Row = Record<string, unknown>;

const venue = { id: "v1", name: "Sala Planta Baja", city: "Málaga", country: "Spain" };
const event = (id: string, title: string, date: string): Row => ({
  id, title, date, image_url: null, venue_id: "v1", venues: venue, event_artists: [],
});

const tables: Record<string, Row[]> = {
  artists: [{ id: "a1", name: "Radiohead" }],
  venues: [venue],
  event_artists: [{ event_id: "old", artist_id: "a1" }, { event_id: "next", artist_id: "a1" }],
  events: [event("old", "A Moon Shaped Pool Tour", "2016-07-26"), event("next", "World Tour", "2027-03-01")],
};

/** Just enough of the Supabase query builder, over the rows above. */
const fake = {
  from(table: string) {
    let rows = tables[table];
    const builder = {
      select: () => builder,
      order: () => builder,
      limit: () => builder,
      // The search_* columns hold the folded text.
      like(column: string, pattern: string) {
        const needle = pattern.slice(1, -1);
        rows = rows.filter((row) => fold(String(row[column.replace("search_", "")])).includes(needle));
        return builder;
      },
      in(column: string, values: unknown[]) {
        rows = rows.filter((row) => values.includes(row[column]));
        return builder;
      },
      lte(column: string, value: string) {
        rows = rows.filter((row) => String(row[column]) <= value);
        return builder;
      },
      gte(column: string, value: string) {
        rows = rows.filter((row) => String(row[column]) >= value);
        return builder;
      },
      then: (resolve: (result: { data: Row[]; error: null }) => unknown) => resolve({ data: rows, error: null }),
    };
    return builder;
  },
} as unknown as SupabaseClient;

const search = async (filters: Parameters<typeof searchConcerts>[1]) =>
  (await searchConcerts(fake, { today: "2026-12-30", ...filters })).map((concert) => concert.id);

describe("searchConcerts", () => {
  it("finds a past concert by artist when the title is the tour's name", async () => {
    expect(await search({ query: "radiohead", when: "past" })).toEqual(["old"]);
  });

  it("separates upcoming concerts from past ones", async () => {
    expect(await search({ query: "radiohead", when: "upcoming" })).toEqual(["next"]);
  });

  it("returns a concert once, newest first, when it matches several ways", async () => {
    expect(await search({ query: "tour" })).toEqual(["next", "old"]);
  });

  it("filters by year and by city ignoring accents", async () => {
    expect(await search({ query: "radiohead", year: "2016", city: "malaga" })).toEqual(["old"]);
    expect(await search({ query: "radiohead", city: "Sevilla" })).toEqual([]);
  });

  it("ignores accents and capitals in what was typed and in what is stored", async () => {
    expect(await search({ query: "MALAGA" })).toEqual(["next", "old"]);
    expect(await search({ query: "rádiohead" })).toEqual(["next", "old"]);
  });

  it("waits for two characters", async () => {
    expect(await search({ query: "r" })).toEqual([]);
    expect(await search({ query: "´´" })).toEqual([]);
  });
});
