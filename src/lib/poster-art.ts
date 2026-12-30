/**
 * Held in reserve: the posters now use the pixel art in poster-pixel.ts, which borrows
 * the palettes and helpers from here.
 *
 * The drawing on a typographic poster. The colour at the top turns into the one
 * at the bottom through a simple shape, leaving both ends clear for the text.
 * Everything is drawn on a 100 × 150 canvas and depends only on the seed, so a
 * night always gets the same poster.
 */

export interface Palette {
  top: string;
  topInk: string;
  bottom: string;
  bottomInk: string;
  accent: string;
}

/** Amber is left out: it stays reserved for actions and ratings. */
export const PALETTES: Palette[] = [
  { top: "#f4dcc0", topInk: "#321a42", bottom: "#3a1f4d", bottomInk: "#fae8d4", accent: "#e8663d" },
  { top: "#0f2f4a", topInk: "#eaf4f2", bottom: "#f0e6d2", bottomInk: "#0f2f4a", accent: "#3fa7a0" },
  { top: "#e7e5d0", topInk: "#1d3528", bottom: "#1f4a3a", bottomInk: "#eef0d8", accent: "#d9764a" },
  { top: "#f4cbc8", topInk: "#4f1230", bottom: "#861d3f", bottomInk: "#fde8e4", accent: "#ee7f63" },
  { top: "#d2cbf0", topInk: "#231a4f", bottom: "#2d2470", bottomInk: "#ece8ff", accent: "#f58fa3" },
  { top: "#1b1b22", topInk: "#f6ece4", bottom: "#ef6a4c", bottomInk: "#1b1b22", accent: "#f7c9b0" },
  { top: "#1f3fae", topInk: "#f4f0e6", bottom: "#f3efe4", bottomInk: "#1f3fae", accent: "#ff8f6b" },
  { top: "#c3e5d4", topInk: "#12383a", bottom: "#12484c", bottomInk: "#e2f5ea", accent: "#f27e6a" },
  { top: "#3d1436", topInk: "#fbe3e6", bottom: "#f2aaa2", bottomInk: "#3d1436", accent: "#b8336a" },
  { top: "#bcdcea", topInk: "#16324f", bottom: "#17385a", bottomInk: "#e6f3f9", accent: "#f6efdf" },
];

export interface Shape {
  d: string;
  fill: string;
}

type Random = () => number;
type Motif = (palette: Palette, random: Random) => Shape[];

/** Small seeded generator (mulberry32 over an FNV-1a hash). */
export function randomFrom(seed: string): Random {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.codePointAt(0)!, 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T>(items: readonly T[], random: Random) => items[Math.floor(random() * items.length)];

const n = (value: number) => String(Math.round(value * 100) / 100);

export function mix(from: string, to: string, amount: number) {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return "#" + [1, 3, 5]
    .map((i) => Math.round(channel(from, i) * (1 - amount) + channel(to, i) * amount).toString(16).padStart(2, "0"))
    .join("");
}

const circle = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
const box = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`;
const ground = (y: number) => box(0, y, 100, 150 - y);

/** Shades between both ends with the accent among them. Mixing the accent itself turns muddy. */
const layers = ({ top, bottom, accent }: Palette) => [mix(top, bottom, 0.2), accent, mix(top, bottom, 0.6), bottom];

const waves: Motif = (palette, random) => {
  const half = 26 + random() * 24;
  return layers(palette).map((fill, i) => {
    const height = 9 + random() * 7;
    const start = -half * (1 + random());
    const swing = `t${n(half)} 0`.repeat(Math.ceil((100 - start) / half));
    return { fill, d: `M${n(start)} ${n(66 + i * 9.5)}q${n(half / 2)} ${n(-height)} ${n(half)} 0${swing}V150H${n(start)}Z` };
  });
};

const peaks: Motif = (palette, random) =>
  layers(palette).map((fill, i) => {
    const count = 2 + Math.floor(random() * 2);
    const width = 100 / count;
    const shift = random() * width;
    let d = `M${n(-width - shift)} 150`;
    for (let x = -width - shift; x < 100 + width; x += width) {
      d += `L${n(x)} ${n(76 + i * 7.5)}L${n(x + width / 2)} ${n(57 + i * 9.5 + random() * 8)}`;
    }
    return { fill, d: `${d}V150Z` };
  });

/** A grid whose pieces grow until they become the bottom colour. */
const grid = (piece: (x: number, y: number, size: number) => string, full: number): Motif => (palette, random) => {
  const columns = pick([8, 10, 12], random);
  const cell = 100 / columns;
  const rows = Math.round(46 / cell);
  const start = 100 - rows * cell;
  const plain: string[] = [];
  const marked: string[] = [];
  for (let row = 0; row < rows; row++) {
    const size = cell * full * ((row + 0.6) / rows);
    for (let column = 0; column < columns; column++) {
      const target = row > 0 && row < rows - 1 && random() < 0.09 ? marked : plain;
      target.push(piece((column + 0.5) * cell, start + (row + 0.5) * cell, size));
    }
  }
  return [
    { fill: palette.bottom, d: plain.join("") + ground(100) },
    { fill: palette.accent, d: marked.join("") },
  ];
};

const squares = grid((x, y, size) => box(x - size / 2, y - size / 2, size, size), 1);
const dots = grid((x, y, size) => circle(x, y, size / 2), 1.15);
const diamonds = grid((x, y, size) => `M${n(x)} ${n(y - size / 2)}l${n(size / 2)} ${n(size / 2)}l${n(-size / 2)} ${n(size / 2)}l${n(-size / 2)} ${n(-size / 2)}Z`, 1.5);

const sun: Motif = ({ top, bottom, accent }, random) => {
  const x = 32 + random() * 36;
  const slats = [0, 1, 2].map((i) => box(0, 74 + i * 7.5, 100, 1.4 + i * 1.3)).join("");
  return [
    { fill: accent, d: circle(x, 85, 29) },
    { fill: top, d: slats },
    { fill: bottom, d: ground(100) },
  ];
};

const arcs: Motif = ({ top, bottom, accent }, random) => {
  const x = pick([0, 50, 100], random);
  const reach = 44;
  const step = reach / 5;
  const fills = [bottom, top, accent, top, bottom];
  return [
    ...fills.map((fill, i) => ({ fill, d: circle(x, 100, reach - i * step) })),
    { fill: bottom, d: ground(100) },
  ];
};

const bars: Motif = ({ top, bottom, accent }, random) => {
  const count = pick([9, 11, 13], random);
  const width = 100 / count;
  const phase = random() * 6;
  const special = Math.floor(random() * count);
  const heights = Array.from({ length: count }, (_, i) => 7 + 14 * (1 + Math.sin(phase + i * 0.9)) + random() * 7);
  const draw = (i: number) => box(i * width + width * 0.14, 100 - heights[i], width * 0.72, heights[i]);
  return [
    { fill: mix(top, bottom, 0.22), d: heights.map((h, i) => box(i * width + width * 0.14, 100 - Math.min(44, h + 6), width * 0.72, 20)).join("") },
    { fill: bottom, d: heights.map((_, i) => (i === special ? "" : draw(i))).join("") + ground(100) },
    { fill: accent, d: draw(special) },
  ];
};

/** Quarter circles turned at random, like floor tiles. */
const tiles: Motif = ({ top, bottom, accent }, random) => {
  const shades = [bottom, bottom, accent, mix(top, bottom, 0.3)];
  const size = 20;
  const shapes: Shape[] = [];
  for (let row = 0; row < 2; row++) {
    for (let column = 0; column < 5; column++) {
      if (row === 0 && random() < 0.25) continue;
      const x = column * size;
      const y = 60 + row * size;
      shapes.push({
        fill: pick(shades, random),
        d: pick([
          `M${x} ${y}h${size}a${size} ${size} 0 0 1 ${-size} ${size}Z`,
          `M${x + size} ${y}v${size}a${size} ${size} 0 0 1 ${-size} ${-size}Z`,
          `M${x + size} ${y + size}h${-size}a${size} ${size} 0 0 1 ${size} ${-size}Z`,
          `M${x} ${y + size}v${-size}a${size} ${size} 0 0 1 ${size} ${size}Z`,
        ], random),
      });
    }
  }
  return [...shapes, { fill: bottom, d: ground(100) }];
};

/** Slanted lines that thicken until they close. */
const stripes: Motif = ({ bottom, accent }, random) => {
  const slope = pick([-9, 9], random);
  const count = 7;
  const special = 1 + Math.floor(random() * (count - 2));
  const band = (y: number, height: number) => `M0 ${n(y + slope)}L100 ${n(y - slope)}v${n(height)}L0 ${n(y + slope + height)}Z`;
  const lines = Array.from({ length: count }, (_, i) => band(60 + i * 5.2, 0.7 + i * 0.6));
  return [
    { fill: bottom, d: lines.filter((_, i) => i !== special).join("") + band(95.5, 80) },
    { fill: accent, d: lines[special] },
  ];
};

/** A moon that fills up, or empties, across the night. */
const phases: Motif = ({ top, bottom, accent }, random) => {
  const r = 13;
  const y = 78;
  const offsets = [8, 15, 0];
  if (random() < 0.5) offsets.reverse();
  const full = pick([accent, bottom], random);
  return [
    ...offsets.flatMap((offset, i) => {
      const x = 20 + i * 30;
      const moon = { fill: offset ? bottom : full, d: circle(x, y, r) };
      return offset ? [moon, { fill: top, d: circle(x + offset, y, r) }] : [moon];
    }),
    { fill: bottom, d: ground(100) },
  ];
};

export const MOTIFS = { waves, squares, sun, peaks, dots, arcs, bars, diamonds, tiles, stripes, phases };
const NAMES = Object.keys(MOTIFS) as (keyof typeof MOTIFS)[];

/** The band chooses the colours; each of its nights, the drawing. */
export function posterArt(band: string, night: string): { palette: Palette; shapes: Shape[] } {
  const palette = pick(PALETTES, randomFrom(band));
  const random = randomFrom(`${band}|${night}`);
  return { palette, shapes: MOTIFS[pick(NAMES, random)](palette, random).filter((shape) => shape.d) };
}
