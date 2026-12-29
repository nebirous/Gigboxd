import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  existing: null as Record<string, unknown> | null,
  readError: null as { message: string } | null,
  upsert: vi.fn(),
}));

vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => {
    const from = (table: string) => ({
      ...query,
      select: () => from(table),
      eq: () => from(table),
      maybeSingle: async () =>
        table === "events"
          ? { data: { id: "event-1", title: "Tour", date: "2024-05-01", venues: { name: "Sala", city: "Granada" } }, error: null }
          : { data: db.existing, error: db.readError },
    });
    const query = {
      upsert: async (row: unknown, options: unknown) => {
        db.upsert(row, options);
        return { error: null };
      },
    };
    return {
      auth: { getClaims: async () => ({ data: { claims: { sub: "user-1" } } }) },
      from,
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
  db.upsert.mockClear();
});

describe("logging an event again", () => {
  it("prefills the form with the saved status, rating and review", async () => {
    db.existing = { status: "Attended", rating: 4.5, review_text: "Great night" };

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

  it("keeps the original creation date when saving", async () => {
    const form = new FormData();
    form.set("eventId", "event-1");
    form.set("status", "Attended");
    form.set("rating", "3");
    form.set("reviewText", "Still good");

    await expect(createLogEntry(form)).rejects.toThrow("redirect:/event/event-1");

    expect(db.upsert).toHaveBeenCalledOnce();
    expect(db.upsert.mock.calls[0][0]).not.toHaveProperty("created_at");
  });

  it("refuses to plan a show that already happened", async () => {
    const form = new FormData();
    form.set("eventId", "event-1");
    form.set("status", "Going");

    await expect(createLogEntry(form)).rejects.toThrow("error=pastGoing");
    expect(db.upsert).not.toHaveBeenCalled();
  });
});
