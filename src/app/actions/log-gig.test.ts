import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());

vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => ({
    auth: { getSession: async () => ({ data: { session: { user: { id: "user-1" } } } }) },
    rpc,
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { logGig } from "./log-gig";

function gig(fields: Record<string, string> = {}) {
  const form = new FormData();
  const values = {
    title: "Tour", date: "2024-05-01", venueName: "Sala", venueCity: "Granada", venueCountry: "Spain",
    status: "Attended", rating: "4", bands: '[{"name":"The Band","isHeadliner":true}]', ...fields,
  };
  for (const [key, value] of Object.entries(values)) form.set(key, value);
  return form;
}

beforeEach(() => {
  rpc.mockReset().mockResolvedValue({ error: null });
});

describe("logGig", () => {
  it("saves everything through a single database call", async () => {
    expect(await logGig(gig())).toEqual({ success: true });

    expect(rpc).toHaveBeenCalledOnce();
    expect(rpc.mock.calls[0]).toEqual(["log_gig", expect.objectContaining({
      p_title: "Tour", p_venue_name: "Sala", p_rating: 4,
      p_bands: [{ name: "The Band", isHeadliner: true }],
    })]);
  });

  it("explains a duplicate entry", async () => {
    rpc.mockResolvedValue({ error: { code: "23505", message: "duplicate key" } });

    expect(await logGig(gig())).toEqual({ error: "You have already logged this specific entry." });
  });

  it("sends no rating for a Going show", async () => {
    await logGig(gig({ status: "Going" }));

    expect(rpc.mock.calls[0][1]).toMatchObject({ p_rating: null });
  });
});
