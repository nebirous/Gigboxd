import { describe, expect, it } from "vitest";
import { dictionaries } from "./i18n/dictionaries";
import { fitHeading, posterText } from "./poster";
import { drawScene, SCENES } from "./poster-pixel";
import { MOTIFS, PALETTES, randomFrom } from "./poster-art";

const bill = (...names: string[]) => names.map((name) => ({ is_headliner: name.endsWith("*"), artists: { name: name.replace("*", "") } }));

describe("posterText", () => {
  it("puts whoever leads the night first and the rest below", () => {
    const { heading, support } = posterText({ title: "Tour", event_artists: bill("Opener", "Star*") });
    expect(heading).toEqual(["Star"]);
    expect(support).toEqual(["Opener"]);
  });

  it("shares the heading between equals, but falls back to the title on a long bill or without artists", () => {
    expect(posterText({ title: "Tour", event_artists: bill("One", "Two") }).heading).toEqual(["One", "Two"]);
    expect(posterText({ title: "Candiles", event_artists: bill("1", "2", "3", "4") })).toMatchObject({
      heading: ["Candiles"], support: ["1", "2", "3", "4"],
    });
    expect(posterText({ title: "Tour" }).heading).toEqual(["Tour"]);
  });

  it("names a festival after itself without repeating the year", () => {
    const festival = { title: "SonicBlast Fest 2026", is_festival: true, date: "2026-08-05", end_date: "2026-08-08" };
    expect(posterText({ ...festival, event_artists: bill("Small", "Big*") })).toMatchObject({
      heading: ["SonicBlast Fest"], support: ["Big", "Small"], date: { days: "05–08/08", year: "2026" },
    });
    expect(posterText({ title: "2026", date: "2026-01-01" }).heading).toEqual(["2026"]);
  });

  it("writes dates day first, across months and years", () => {
    const date = (from: string, to?: string | null) => posterText({ title: "x", date: from, end_date: to }).date;
    expect(date("2024-05-01", null)).toEqual({ days: "01/05", year: "2024" });
    expect(date("2024-05-01", "2024-05-01")).toEqual({ days: "01/05", year: "2024" });
    expect(date("2026-07-30", "2026-08-02")).toEqual({ days: "30/07–02/08", year: "2026" });
    expect(date("2026-12-31", "2027-01-01")).toEqual({ days: "31/12–01/01", year: "2026–2027" });
  });

  it("draws each night of a band differently and always the same way", () => {
    const art = (date: string) => posterText({ title: "Tour", date, event_artists: bill("Radiohead*") }).art;
    const dates = ["2012-07-10", "2016-07-26", "2017-06-14", "2025-11-04", "2026-04-14"];
    expect(new Set(dates.map((date) => JSON.stringify(art(date).shapes))).size).toBe(dates.length);
    expect(art(dates[0])).toEqual(art(dates[0]));
  });
});

it("draws the chosen scene, and the usual one if it is unknown", () => {
  const art = (scene?: string) => JSON.stringify(posterText({ title: "Tour", date: "2024-05-01", custom: { scene } }).art);
  expect(art("raven")).not.toBe(art("cassette"));
  expect(art("gone")).toBe(art());
});

it("has a name in both languages for every scene", () => {
  for (const { media } of Object.values(dictionaries)) {
    expect(Object.keys(media.scenes).sort()).toEqual(SCENES.map(({ name }) => name).sort());
  }
});

it("draws every scene inside the canvas, whatever the seed", () => {
  for (const { name, scene, palettes } of SCENES) {
    for (let seed = 0; seed < 30; seed++) {
      const shapes = drawScene(scene, palettes[seed % palettes.length], randomFrom(`${seed}`));
      expect(shapes.length, name).toBeGreaterThan(2);
      for (const { d, fill } of shapes) {
        expect(fill, name).toMatch(/^#[0-9a-f]{6}$/);
        expect(d, name).toMatch(/^(M\d+ \d+h\d+v1h-\d+z)+$/);
      }
    }
  }
});

it("draws every motif with valid numbers", () => {
  for (const [name, motif] of Object.entries(MOTIFS)) {
    for (let seed = 0; seed < 50; seed++) {
      for (const { d } of motif(PALETTES[seed % PALETTES.length], randomFrom(`${seed}`))) {
        expect(d, name).not.toMatch(/NaN|Infinity|undefined|e-/);
      }
    }
  }
});

it("shrinks long headings so they stay above the drawing", () => {
  expect(fitHeading(["To-Yo"]).size).toBe(24);
  for (const lines of [["Interestelar"], ["Festival Internacional Sierra Celta de Andalucía"], ["Viva Belgrado", "Angine de Poitrine", "Rufus T. Firefly"]]) {
    expect(fitHeading(lines).size).toBeLessThan(18);
    expect(fitHeading(lines).height).toBeLessThanOrEqual(40);
  }
});

it("keeps every ink readable on its paper", () => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const { top, topInk, bottom, bottomInk } of new Set([...PALETTES, ...SCENES.flatMap((scene) => scene.palettes)])) {
    for (const [paper, ink] of [[top, topInk], [bottom, bottomInk]]) {
      const [dark, light] = [luminance(paper), luminance(ink)].sort((a, b) => a - b);
      expect((light + 0.05) / (dark + 0.05), paper).toBeGreaterThan(4.5);
    }
  }
});
