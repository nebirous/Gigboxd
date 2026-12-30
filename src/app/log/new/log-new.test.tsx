import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  existing: null as Record<string, unknown> | null,
  readError: null as { message: string } | null,
  rpc: vi.fn(),
  artists: [] as string[],
}));

vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => {
    const from = (table: string) => ({
      select: () => from(table),
      eq: () => from(table),
      maybeSingle: async () =>
        table === "events"
          ? { data: {
              id: "event-1", title: "Tour", date: "2024-05-01", venues: { name: "Sala", city: "Granada" },
              event_artists: db.artists.map((name, i) => ({
                artist_id: name, artists: { id: name, name }, is_headliner: i === 0,
              })),
            }, error: null }
          : { data: db.existing, error: db.readError },
    });
    return {
      auth: { getClaims: async () => ({ data: { claims: { sub: "user-1" } } }) },
      from,
      rpc: db.rpc,
    };
  },
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
  useSearchParams: () => new URLSearchParams("eventId=event-1"),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createLogEntry } from "./actions";
import LogNewPage from "./page";

async function renderPage() {
  const page = await LogNewPage({ searchParams: Promise.resolve({ eventId: "event-1" }) });
  return renderToStaticMarkup(page);
}

beforeEach(() => {
  db.existing = null;
  db.readError = null;
  db.artists = [];
  db.rpc.mockReset().mockResolvedValue({ error: null });
});

describe("logging an event again", () => {
  it("prefills the form with the saved status, rating and review", async () => {
    db.existing = { status: "Attended", rating: 4.5, log_notes: { body: "Great night" } };

    const html = await renderPage();

    expect(html).toContain("Great night");
    expect(html).toContain('name="rating" value="4.5"');
    expect(html).toContain('name="status" value="Attended"');
    expect(html).toContain("Sala, Granada");
  });

  it("starts empty when there is no saved log", async () => {
    const html = await renderPage();

    expect(html).toContain('name="rating" value=""');
    expect(html).toContain('name="status" value="Attended"');
  });

  it("does not offer an empty form when the saved log cannot be read", async () => {
    db.readError = { message: "boom" };

    await expect(renderPage()).rejects.toThrow("Could not load");
  });

  it("only offers artist ratings with multiple performers and restores saved half stars", async () => {
    db.artists = ["First"];
    expect(await renderPage()).not.toContain('name="artistRatings"');
    db.artists.push("Second");
    db.existing = {
      status: "Attended", rating: null, log_notes: null,
      log_artist_ratings: [{ artist_id: "Second", rating: 3.5 }],
    };
    const html = await renderPage();
    expect(html).toContain('name="artistRatings" value="{&quot;Second&quot;:3.5}"');
    expect(html).toContain('aria-label="Nota de Second"');
    expect(html).toContain('aria-valuenow="3.5"');
    expect(html).toContain('name="rating" value=""');
  });

  it("saves the entire entry in one transaction without sending a user or creation date", async () => {
    db.artists = ["First", "Second"];
    const form = new FormData();
    form.set("eventId", "event-1");
    form.set("status", "Attended");
    form.set("rating", "3");
    form.set("reviewText", "Still good");
    form.set("artistRatings", '{"First":4.5}');

    await expect(createLogEntry(form)).rejects.toThrow("redirect:/event/event-1");

    expect(db.rpc).toHaveBeenCalledExactlyOnceWith("save_log_entry", {
      p_event_id: "event-1", p_status: "Attended", p_rating: 3,
      p_review: "Still good", p_artist_ratings: { First: 4.5 },
    });
  });

  it("refuses artists outside the line-up before saving", async () => {
    db.artists = ["First", "Second"];
    const form = new FormData();
    form.set("eventId", "event-1");
    form.set("artistRatings", '{"Other":3.5}');
    await expect(createLogEntry(form)).rejects.toThrow("error=rating");
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("refuses to plan a show that already happened", async () => {
    const form = new FormData();
    form.set("eventId", "event-1");
    form.set("status", "Going");

    await expect(createLogEntry(form)).rejects.toThrow("error=pastGoing");
    expect(db.rpc).not.toHaveBeenCalled();
  });
});
