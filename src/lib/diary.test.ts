import { describe, expect, it } from "vitest";
import { buildDiary, type DiaryEntry } from "./diary";

const entry = (
  id: string,
  date: string,
  { status = "Attended", city = "Málaga", venue = "Sala A", artists = ["Band"], festival = false, review = null }: {
    status?: DiaryEntry["status"]; city?: string; venue?: string; artists?: string[]; festival?: boolean; review?: string | null;
  } = {}
): DiaryEntry => ({
  id, status, rating: null, log_notes: review ? { body: review } : null,
  events: {
    id: `event-${id}`, title: `Tour ${id}`, date, image_url: null, is_festival: festival,
    venues: { id: venue, name: venue, city },
    event_artists: artists.map((name) => ({ is_headliner: true, artists: { id: name, name } })),
  },
});

const entries = [
  entry("a", "2016-07-26", { artists: ["Radiohead"], venue: "Sala B", city: "Sevilla", review: "Great" }),
  entry("b", "2025-03-01", { artists: ["Triángulo"] }),
  entry("c", "2025-08-01", { artists: ["Triángulo", "Other"], festival: true }),
  entry("d", "2025-09-01", { artists: ["Triángulo"] }),
  entry("plan", "2027-05-01", { status: "Going" }),
  entry("stale", "2026-05-01", { status: "Going" }),
];

const ids = (diary: ReturnType<typeof buildDiary>) => diary.groups.flatMap((g) => g.nights.map((n) => n.id));

describe("buildDiary", () => {
  const diary = buildDiary(entries, "2026-12-30");

  it("orders nights by the concert's date, grouped by year", () => {
    expect(diary.groups.map((g) => g.year)).toEqual(["2025", "2016"]);
    expect(ids(diary)).toEqual(["d", "c", "b", "a"]);
  });

  it("keeps plans out of the timeline", () => {
    expect(diary.upcoming.map((n) => n.id)).toEqual(["plan"]);
    expect(diary.toConfirm.map((n) => n.id)).toEqual(["stale"]);
  });

  it("asks for confirmation only after the last day of a festival", () => {
    const festival = entry("fest", "2026-08-27", { festival: true, status: "Going" });
    festival.events!.end_date = "2026-08-29";
    expect(buildDiary([festival], "2026-08-29").upcoming).toEqual([festival]);
    expect(buildDiary([festival], "2026-08-30").toConfirm).toEqual([festival]);
  });

  it("does not count a festival's line-up as artists seen", () => {
    expect(diary.stats.artists[0]).toEqual({ name: "Triángulo", count: 2 });
    expect(diary.stats.venues[0]).toEqual({ name: "Sala A", count: 3 });
    expect(diary.stats.cities).toEqual([{ name: "Málaga", count: 3 }, { name: "Sevilla", count: 1 }]);
  });

  it("filters by year, type, notes and text without accents", () => {
    expect(ids(buildDiary(entries, "2026-12-30", { year: "2016" }))).toEqual(["a"]);
    expect(ids(buildDiary(entries, "2026-12-30", { type: "festival" }))).toEqual(["c"]);
    expect(ids(buildDiary(entries, "2026-12-30", { reviewed: "true" }))).toEqual(["a"]);
    expect(ids(buildDiary(entries, "2026-12-30", { q: "triangulo", type: "gig" }))).toEqual(["d", "b"]);
  });

  it("offers every attended year even while one is selected", () => {
    expect(buildDiary(entries, "2026-12-30", { year: "2016" }).years).toEqual(["2025", "2016"]);
  });
});
