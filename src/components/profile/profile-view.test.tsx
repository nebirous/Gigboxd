import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

type Reply = { data: unknown[] | null; error: { message: string } | null };
const db = vi.hoisted(() => ({ logs: {} as Reply, best_gigs: {} as Reply }));

vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => ({
    from: (table: "logs" | "best_gigs") => {
      const query = { select: () => query, eq: () => query, order: () => query, then: (done: (reply: Reply) => void) => done(db[table]) };
      return query;
    },
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/lib/i18n/server", async () => {
  const { dictionaries } = await import("@/lib/i18n/dictionaries");
  return { getI18n: async () => ({ locale: "es", t: dictionaries.es }) };
});
vi.mock("@/lib/entry-media", () => ({ loadPosters: async () => new Map(), withPoster: <T,>(event: T) => event }));
vi.mock("@/components/profile/profile-header", () => ({ ProfileHeader: () => null }));
vi.mock("@/app/profile/[username]/actions", () => ({ addBestGig: vi.fn(), removeBestGig: vi.fn() }));

import { ProfileView } from "./profile-view";

const night = (id: string, date: string, is_festival = false) => ({
  id, event_id: id, rating: null, position: 0,
  events: { id, title: id, date, image_url: null, is_festival, venues: null, event_artists: [] },
});

const render = async (isOwner: boolean, username = "ana", is_public = true) =>
  renderToStaticMarkup(await ProfileView({ profile: { id: "u", username, is_public }, isOwner, path: "/profile/ana" }));

beforeEach(() => {
  db.logs = { data: [], error: null };
  db.best_gigs = { data: [], error: null };
});

it("puts the most recent night first, whenever it was added", async () => {
  db.logs.data = [night("old", "2009-05-01"), night("new", "2024-05-01"), night("fest", "2023-08-01", true)];

  const html = await render(true);

  expect(html.indexOf("/event/new")).toBeLessThan(html.indexOf("/event/old"));
  expect(html.indexOf("/event/fest")).toBeGreaterThan(html.indexOf("Festivales"));
});

it("offers to add things only on your own profile", async () => {
  expect(await render(true)).toContain("Añadir favorito en el hueco 1");
  const visited = await render(false);
  expect(visited).not.toContain("<button");
  expect(visited).not.toContain("/discover");
});

it("says a diary is private instead of empty, except to its owner", async () => {
  expect(await render(false, "ana", false)).toContain("Este diario es privado");
  expect(await render(true, "ana", false)).not.toContain("Este diario es privado");
});

it("asks for a username only while it is the provisional one, and only its owner", async () => {
  const provisional = "user_0123456789abcdef01";
  expect(await render(true, provisional)).toContain("/settings");
  expect(await render(false, provisional)).not.toContain("/settings");
  expect(await render(true)).not.toContain("/settings");
});

it("links each favourite to its night", async () => {
  db.best_gigs.data = [night("fav", "2024-05-01")];
  expect(await render(false)).toContain('href="/event/fav"');
});

it("does not claim the shelves are empty when they could not be read", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  db.logs = { data: null, error: { message: "down" } };

  const html = await render(true);

  expect(html).toContain("No hemos podido cargar todo el perfil");
  expect(html).not.toContain("Aún no hay conciertos");
});
