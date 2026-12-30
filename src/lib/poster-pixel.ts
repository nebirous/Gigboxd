/**
 * Pixel art for concerts without a picture. Scenes are painted on a grid of 40 × 60
 * fat pixels: rows 19 to 39 hold the drawing and the rest is left to the text. It
 * all depends on the seed, so a night always gets the same poster.
 */
import { mix, pick, PALETTES, randomFrom, type Palette, type Shape } from "./poster-art";

const COLUMNS = 40;
const ROWS = 60;
const FLOOR = 40;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

type Random = () => number;
type Inks = ReturnType<typeof inksOf>;

const brightness = (hex: string) =>
  parseInt(hex.slice(1, 3), 16) * 0.3 + parseInt(hex.slice(3, 5), 16) * 0.59 + parseInt(hex.slice(5, 7), 16) * 0.11;

function inksOf({ top, topInk, bottom, bottomInk, accent }: Palette) {
  const [dark, light] = brightness(top) < brightness(bottom) ? [top, bottom] : [bottom, top];
  return {
    top, bottom, accent, dark, light,
    pale: brightness(topInk) > brightness(bottomInk) ? topInk : bottomInk,
    haze: mix(top, bottom, 0.16),
    far: mix(top, bottom, 0.34),
    near: mix(top, bottom, 0.66),
    glow: mix(accent, "#fff6e0", 0.5),
    shade: mix(accent, dark, 0.35),
    metal: mix(dark, light, 0.3),
  };
}

class Grid {
  private cells = new Map<number, string>();

  set(x: number, y: number, ink: string) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < COLUMNS && y >= 0 && y < FLOOR) this.cells.set(y * COLUMNS + x, ink);
  }

  rect(x: number, y: number, w: number, h: number, ink: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, ink);
  }

  /** The calm area under the scene, where the date goes. */
  ground(ink: string) {
    for (let cell = FLOOR * COLUMNS; cell < ROWS * COLUMNS; cell++) this.cells.set(cell, ink);
  }

  /** A box with its corners nibbled off. */
  panel(x: number, y: number, w: number, h: number, ink: string) {
    this.rect(x + 1, y, w - 2, h, ink);
    this.rect(x, y + 1, w, h - 2, ink);
  }

  disc(cx: number, cy: number, r: number, ink: string) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * 0.4) this.set(x, y, ink);
      }
    }
  }

  /** Ordered dithering: `amount` goes from 0 (nothing) to 1 (solid). */
  speck(x: number, y: number, amount: number, ink: string) {
    if (amount * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5) this.set(x, y, ink);
  }

  sprite(rows: string[], x: number, y: number, inks: Record<string, string>, flip = false) {
    rows.forEach((row, j) => [...row].forEach((key, i) => {
      if (inks[key]) this.set(flip ? x + row.length - 1 - i : x + i, y + j, inks[key]);
    }));
  }

  /** Draws the left half and its reflection. */
  mirror(rows: string[], x: number, y: number, inks: Record<string, string>) {
    this.sprite(rows, x, y, inks);
    this.sprite(rows, x + rows[0].length, y, inks, true);
  }

  /** A body lying on its side: half its height at each column. */
  profile(halves: number[], x: number, y: number, ink: string, edge: string) {
    halves.forEach((half, i) => {
      this.rect(x + i, y - half, 1, half * 2 + 1, ink);
      this.set(x + i, y + half, edge);
    });
  }

  /** One path per ink, with neighbouring pixels joined into strips. */
  shapes(): Shape[] {
    const paths = new Map<string, string>();
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLUMNS; x++) {
        const ink = this.cells.get(y * COLUMNS + x);
        if (!ink) continue;
        let end = x + 1;
        while (end < COLUMNS && this.cells.get(y * COLUMNS + end) === ink) end++;
        paths.set(ink, `${paths.get(ink) ?? ""}M${x} ${y}h${end - x}v1h${x - end}z`);
        x = end - 1;
      }
    }
    return [...paths].map(([fill, d]) => ({ fill, d }));
  }
}

type Scene = (g: Grid, ink: Inks, random: Random) => void;

const between = (random: Random, from: number, to: number) => from + Math.floor(random() * (to - from + 1));

function sky(g: Grid, ink: string, from = 20, to = FLOOR) {
  for (let y = from; y < to; y++) for (let x = 0; x < COLUMNS; x++) g.speck(x, y, (y - from) / (to - from), ink);
}

function stars(g: Grid, ink: string, random: Random, count = 9) {
  for (let i = 0; i < count; i++) g.set(between(random, 1, 38), between(random, 20, 30), ink);
}

/** Heights of a jagged ridge. */
function ridge(random: Random, base: number, swing: number) {
  const [a, b, p, q] = [random(), random(), random() * 40, random() * 40];
  const wave = (x: number, length: number) => Math.abs((((x % length) + length) % length) / length - 0.5) * 2;
  return (x: number) => Math.round(base - swing * (0.7 * wave(x + p, 19 + a * 9) + 0.3 * wave(x + q, 7 + b * 4)));
}

const PALM = ["...##...##..", "..####.####.", ".##..###..##", ".#..#####..#", "...##.#.##..", "...#..#..#..", "......#.....", ".....##.....", ".....#......", ".....#......", "....##......", "....##......"];

const sea: Scene = (g, ink, random) => {
  sky(g, ink.haze);
  const x = between(random, 13, 26);
  g.disc(x, 32, 9, ink.accent);
  for (let y = 21; y < 29; y++) for (let i = x - 9; i <= x + 9; i++) {
    if ((i - x) ** 2 + (y - 32) ** 2 < 84) g.speck(i, y, (29 - y) / 9, ink.glow);
  }
  g.rect(0, 34, COLUMNS, 6, ink.near);
  for (let y = 34; y < 40; y++) {
    for (let i = 0; i < COLUMNS; i++) g.speck(i, y, (y - 34) / 6, ink.bottom);
    const half = 8 - (y - 34) + between(random, -1, 1);
    if (y % 2 === 0) g.rect(x - half, y, half * 2 + 1, 1, ink.accent);
  }
  const right = x < 20;
  g.sprite(PALM, right ? 28 : 0, 28, { "#": ink.bottom }, !right);
  g.rect(right ? 27 : 0, 39, 13, 1, ink.bottom);
};

const CACTUS = ["...##...", "...##...", "#..##..#", "#..##..#", "#..##..#", "######.#", ".#.#####", "...##...", "...##...", "...##...", "...##..."];

const desert: Scene = (g, ink, random) => {
  sky(g, ink.haze);
  g.disc(between(random, 12, 27), 27, 6, ink.accent);
  const back = ridge(random, 36, 4);
  const front = ridge(random, 40, 3);
  for (let x = 0; x < COLUMNS; x++) {
    for (let y = back(x); y < FLOOR; y++) g.set(x, y, y === back(x) ? ink.near : ink.far);
    for (let y = front(x); y < FLOOR; y++) g.set(x, y, ink.bottom);
  }
  g.sprite(CACTUS, between(random, 2, 7), 29, { "#": ink.bottom }, random() < 0.5);
  g.sprite(CACTUS.slice(0, 8), between(random, 28, 31), 32, { "#": ink.bottom }, random() < 0.5);
};

const mountains: Scene = (g, ink, random) => {
  stars(g, ink.near, random);
  g.disc(between(random, 6, 33), 23, 3, ink.accent);
  const back = ridge(random, 37, 13);
  const front = ridge(random, 41, 9);
  for (let x = 0; x < COLUMNS; x++) {
    const rising = back(x + 1) <= back(x);
    for (let y = back(x); y < FLOOR; y++) {
      g.set(x, y, y < back(x) + 3 && y < 30 ? ink.glow : rising ? ink.far : mix(ink.far, ink.near, 0.5));
    }
    for (let y = front(x); y < FLOOR; y++) {
      g.set(x, y, ink.accent);
      g.speck(x, y, (y - front(x)) / Math.max(2, FLOOR - front(x)) + 0.1, ink.bottom);
    }
  }
};

const city: Scene = (g, ink, random) => {
  stars(g, ink.near, random, 7);
  const moon = between(random, 7, 32);
  g.disc(moon, 24, 3.4, ink.accent);
  g.disc(moon + 2, 23, 2.6, ink.top);
  for (let x = -2; x < COLUMNS; x += 5) g.rect(x, between(random, 27, 33), 5, 13, ink.far);
  for (let x = -between(random, 0, 3); x < COLUMNS;) {
    const width = pick([5, 7, 7, 9], random);
    const y = between(random, 28, 35);
    g.rect(x, y, width, FLOOR - y, ink.bottom);
    if (random() < 0.4) g.rect(x + (width >> 1), y - 3, 1, 3, ink.bottom);
    for (let j = y + 2; j < FLOOR - 1; j += 2) for (let i = x + 1; i < x + width - 1; i += 2) {
      const lit = random();
      g.set(i, j, lit < 0.4 ? ink.accent : lit < 0.55 ? ink.glow : ink.near);
    }
    x += width + pick([0, 0, 1], random);
  }
};

const stage: Scene = (g, ink, random) => {
  const lamps = [4, 14, 25, 35];
  for (const lamp of lamps) {
    const lean = (19.5 - lamp) * 0.03 + random() * 0.5 - 0.25;
    for (let y = 21; y < 37; y++) {
      const centre = lamp + lean * (y - 21);
      const half = 0.6 + (y - 21) * 0.2;
      g.rect(Math.round(centre - half), y, Math.round(half * 2), 1, ink.haze);
    }
  }
  g.rect(0, 19, COLUMNS, 1, ink.near);
  for (let x = 0; x < COLUMNS; x++) if (x % 3) g.set(x, 20, ink.far);
  for (const lamp of lamps) {
    g.rect(lamp - 1, 20, 3, 2, ink.near);
    g.rect(lamp - 1, 22, 3, 1, ink.glow);
  }
  for (const x of [2, 30]) {
    g.panel(x, 26, 8, 11, ink.metal);
    g.rect(x + 1, 27, 6, 1, ink.accent);
    for (let j = 29; j < 36; j++) for (let i = x + 1; i < x + 7; i++) if ((i + j) % 2) g.set(i, j, ink.dark);
  }
  // Drum kit, seen from the front row.
  for (const [x, tilt] of [[11, -1], [25, 1]]) {
    g.rect(x + 1, 26, 1, 11, ink.near);
    g.rect(x - 1, 25, 5, 1, ink.glow);
    g.set(tilt < 0 ? x - 2 : x + 4, 26, ink.glow);
  }
  for (const x of [14, 20]) {
    g.panel(x, 25, 5, 4, ink.accent);
    g.rect(x, 25, 5, 1, ink.light);
  }
  g.disc(19, 32, 5, ink.accent);
  g.disc(19, 32, 3.8, ink.light);
  g.disc(19, 32, 1.4, pick([ink.accent, ink.dark, ink.shade], random));
  for (const x of [11, 23]) {
    g.panel(x, 31, 5, 6, ink.accent);
    g.rect(x, 31, 5, 1, ink.light);
  }
  g.rect(0, 37, COLUMNS, 3, ink.near);
  for (let x = between(random, -2, 0); x < COLUMNS; x += 4) {
    const y = between(random, 37, 38);
    g.panel(x, y, 3, 4, ink.bottom);
    if (random() < 0.35) g.rect(x + 3, y - 3, 1, 6, ink.bottom);
  }
};

const camp: Scene = (g, ink, random) => {
  stars(g, ink.near, random, 8);
  for (let x = between(random, -2, 0); x < COLUMNS; x += between(random, 5, 8)) {
    const y = between(random, 26, 30);
    for (let j = y; j < FLOOR; j++) {
      const half = Math.min(3, ((j - y) % 4) * 0.8 + (j - y) * 0.16);
      g.rect(Math.round(x + 2 - half), j, Math.round(half * 2) + 1, 1, ink.far);
    }
  }
  const tent = (x: number, half: number, color: string, stripe: string) => {
    for (let j = 0; j <= half; j++) for (let i = -j; i <= j; i++) {
      const door = Math.abs(i) < (j - half * 0.35) * 0.6;
      g.set(x + i, FLOOR - 1 - half + j, door ? ink.bottom : (i + 40) % 4 < 2 ? color : stripe);
    }
    g.set(x, FLOOR - 2 - half, ink.near);
  };
  tent(between(random, 27, 31), 9, ink.shade, ink.accent);
  tent(between(random, 9, 13), 11, ink.accent, ink.glow);
  for (let x = 0; x < COLUMNS; x++) {
    const y = 21 + Math.round(3 * Math.sin(((x % 20) / 20) * Math.PI));
    g.set(x, y, ink.near);
    if (x % 4 === 2) g.set(x, y + 1, ink.accent);
  }
};

const COW = ["#......", "######.", "##o###.", ".####..", ".#..#.."];

const ufo: Scene = (g, ink, random) => {
  stars(g, ink.near, random, 10);
  const x = between(random, 13, 26);
  for (let y = 28; y < FLOOR; y++) {
    const half = 3 + (y - 28) * 0.55;
    for (let i = Math.round(x - half); i <= x + half; i++) g.speck(i, y, 0.7 - (y - 28) * 0.03, ink.glow);
  }
  g.disc(x, 23, 3, ink.glow);
  g.rect(x - 6, 24, 13, 1, ink.accent);
  g.rect(x - 9, 25, 19, 2, ink.accent);
  g.rect(x - 6, 27, 13, 1, ink.shade);
  for (let i = -7; i <= 7; i += 3.5) g.set(x + i, 26, ink.light);
  const hill = ridge(random, 40, 3);
  for (let i = 0; i < COLUMNS; i++) for (let y = hill(i); y < FLOOR; y++) g.set(i, y, ink.bottom);
  g.sprite(COW, x - 3, 31, { "#": ink.dark, o: ink.light }, random() < 0.5);
};

const cassette: Scene = (g, ink, random) => {
  sky(g, ink.haze);
  g.panel(6, 21, 28, 18, ink.accent);
  g.rect(7, 38, 26, 1, ink.shade);
  g.panel(9, 23, 22, 11, ink.light);
  g.rect(11, 25, between(random, 10, 17), 1, ink.metal);
  const stripes = [ink.accent, ink.shade, ink.dark];
  stripes.forEach((stripe, i) => g.rect(9, 31 + i, 22, 1, stripe));
  g.panel(12, 27, 16, 5, ink.dark);
  for (const x of [15, 24]) {
    g.disc(x, 29, 1.2, ink.light);
    g.set(x, 29, ink.dark);
  }
  g.rect(18, 28, between(random, 2, 4), 3, ink.shade);
  g.rect(12, 36, 16, 3, ink.shade);
  for (const x of [14, 18, 21, 25]) g.set(x, 37, ink.dark);
  for (const [x, y] of [[7, 22], [32, 22], [7, 37], [32, 37]]) g.set(x, y, ink.dark);
};

const vinyl: Scene = (g, ink, random) => {
  sky(g, ink.haze);
  const x = between(random, 25, 28);
  g.disc(x, 30, 9, ink.metal);
  g.disc(x, 30, 8, ink.dark);
  g.disc(x, 30, 6, ink.metal);
  g.disc(x, 30, 5, ink.dark);
  for (let i = 3; i < 8; i++) g.set(x + i * 0.75, 30 - i * 0.75, ink.light);
  g.disc(x, 30, 2.4, ink.glow);
  g.set(x, 30, ink.dark);
  g.rect(4, 21, 19, 19, ink.accent);
  g.rect(22, 21, 1, 19, ink.shade);
  const cover = between(random, 0, 2);
  if (cover === 0) {
    g.disc(13, 29, 5, ink.light);
    g.rect(4, 31, 18, 9, ink.dark);
    for (let i = 0; i < 3; i++) g.rect(9 + i, 33 + i * 2, 9 - i * 2, 1, ink.light);
  } else if (cover === 1) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) g.rect(5 + i * 4, 23 + j * 4, 3, 3, pick([ink.dark, ink.light, ink.shade], random));
  } else {
    for (let i = 0; i < 18; i++) {
      const half = Math.round(1 + 6 * Math.abs(Math.sin(i * 0.7) * Math.sin(i * 0.17)));
      if (i % 2) g.rect(4 + i, 30 - half, 1, half * 2 + 1, ink.light);
    }
  }
};

const speakers: Scene = (g, ink, random) => {
  sky(g, ink.haze);
  const cone = (x: number, y: number, r: number) => {
    g.disc(x, y, r, ink.dark);
    g.disc(x, y, r - 1, pick([ink.accent, ink.shade], random));
    if (r > 2) g.disc(x, y, r - 2.4, ink.dark);
    g.set(x, y, ink.light);
  };
  for (const [x, y] of [[1, 21], [27, 21]]) {
    g.panel(x, y, 12, 20, ink.metal);
    cone(x + 5.5 - 0.5, y + 4, 2);
    cone(x + 5.5 - 0.5, y + 12, 4.4);
    g.set(x + 9, y + 2, ink.accent);
  }
  g.panel(14, 26, 12, 7, ink.accent);
  g.rect(15, 27, 10, 2, ink.dark);
  for (let i = 0; i < 4; i++) g.set(16 + i * 2, between(random, 27, 28), ink.glow);
  g.rect(15, 30, 10, 1, ink.shade);
  g.rect(15, 31, 10, 1, ink.shade);
  g.panel(14, 33, 12, 8, ink.metal);
  cone(17, 36, 2);
  cone(22, 36, 2);
  g.rect(0, 39, COLUMNS, 1, ink.bottom);
};

const boombox: Scene = (g, ink, random) => {
  sky(g, ink.haze);
  g.rect(9, 20, 22, 1, ink.shade);
  g.rect(8, 21, 1, 4, ink.shade);
  g.rect(31, 21, 1, 4, ink.shade);
  g.panel(3, 24, 34, 16, ink.accent);
  g.rect(4, 38, 32, 1, ink.shade);
  g.rect(5, 26, 30, 2, ink.light);
  g.rect(between(random, 8, 30), 26, 1, 2, ink.shade);
  for (const x of [9, 30]) {
    g.disc(x, 33, 4.3, ink.dark);
    g.disc(x, 33, 3, ink.metal);
    g.disc(x, 33, 1.3, ink.glow);
  }
  g.rect(15, 30, 10, 5, ink.dark);
  g.rect(17, 32, 2, 1, ink.light);
  g.rect(21, 32, 2, 1, ink.light);
  for (let i = 0; i < 5; i++) g.set(15 + i * 2 + (i > 2 ? 1 : 0), 36, i === 1 ? ink.dark : ink.light);
};

const synth: Scene = (g, ink, random) => {
  sky(g, ink.haze, 18, 26);
  g.rect(1, 23, 38, 17, ink.accent);
  g.rect(1, 23, 38, 1, ink.glow);
  g.rect(3, 25, 11, 4, ink.dark);
  for (let i = 0; i < 9; i++) g.set(4 + i, 26.5 + Math.sin(i * 0.8 + random()) * 1.2, ink.glow);
  for (let i = 0; i < 5; i++) {
    g.rect(17 + i * 3, 25, 2, 2, ink.dark);
    g.set(17 + i * 3 + between(random, 0, 1), 25, ink.light);
  }
  for (let i = 0; i < 5; i++) g.set(17 + i * 3, 28, random() < 0.5 ? ink.light : ink.shade);
  for (let i = 0; i < 4; i++) g.rect(33 + i, 25 + (i % 2), 1, 4, ink.shade);
  g.rect(3, 30, 34, 9, ink.light);
  const pressed = between(random, 1, 9);
  for (let key = 0; key < 11; key++) {
    const x = 3 + key * 3;
    if (key === pressed) g.rect(x, 30, 3, 9, ink.glow);
    g.rect(x + 2, 30, 1, 9, ink.metal);
    if (![2, 6, 9].includes(key % 7) && key < 10) g.rect(x + 1, 30, 2, 5, ink.dark);
  }
};

const ACOUSTIC = [4, 6, 7, 7, 8, 8, 8, 7, 7, 6, 5, 5, 5, 6, 6, 6, 6, 5, 4];
const NOTE = ["..##", "..#.", "..#.", "###.", "###."];

/** Fretboard and headstock, from the body to the edge. */
function neck(g: Grid, ink: Inks, from: number, y: number) {
  g.rect(from, y - 1, 33 - from, 3, ink.bottom);
  for (let x = from + 2; x < 33; x += 3) g.rect(x, y - 1, 1, 3, ink.near);
  g.panel(33, y - 2, 6, 5, ink.accent);
  for (const x of [34, 36]) for (const peg of [y - 3, y + 3]) g.set(x, peg, ink.bottom);
  g.rect(33, y - 1, 1, 3, ink.light);
}

const guitar: Scene = (g, ink, random) => {
  sky(g, ink.haze);
  if (random() < 0.5) {
    g.profile(ACOUSTIC, 2, 31, ink.accent, ink.shade);
    g.disc(15, 31, 3.2, ink.glow);
    g.disc(15, 31, 2.2, ink.dark);
    g.rect(6, 28, 2, 7, ink.dark);
    neck(g, ink, 18, 31);
    g.rect(8, 31, 25, 1, ink.light);
  } else {
    // Flying V.
    for (let x = 1; x < 20; x++) {
      const outer = Math.min(9, 2 + (19 - x) * 0.48);
      const inner = 11 - x > 0 ? (11 - x) * 0.6 : -1;
      for (let j = 0; j <= outer; j++) if (j > inner) {
        g.set(x, 30 - j, j > outer - 1 ? ink.glow : ink.accent);
        g.set(x, 30 + j, j > outer - 1 ? ink.shade : ink.accent);
      }
    }
    g.rect(13, 29, 1, 3, ink.dark);
    g.rect(16, 29, 1, 3, ink.dark);
    neck(g, ink, 20, 30);
    g.rect(13, 30, 20, 1, ink.light);
  }
  for (const x of [between(random, 20, 23), between(random, 28, 31)]) g.sprite(NOTE, x, between(random, 20, 22), { "#": ink.near });
};

const SKULL = [
  "....####", "..######", ".#######", ".#######", "########", "##oo####", "#oooo###", "#oooo###",
  "##oo##o#", ".#####oo", "..######", "...#####", "...#.#.#", "...#.#.#",
];

const skull: Scene = (g, ink, random) => {
  sky(g, ink.haze);
  const bone = brightness(ink.top) < 110 ? ink.light : ink.bottom;
  const eyes = random() < 0.5 ? ink.top : ink.glow;
  g.sprite(SKULL, 12, 24, { "#": bone, o: eyes });
  g.sprite(SKULL, 20, 24, { "#": bone, o: eyes }, true);
  for (let x = 11; x <= 28; x++) g.set(x, 24.5 - Math.sqrt(Math.max(0, 81 - (x - 19.5) ** 2)) * 0.45, ink.accent);
  for (const x of [9, 27]) {
    g.rect(x + 1, 24, 2, 5, ink.accent);
    g.panel(x, 27, 4, 6, ink.accent);
    g.rect(x + (x < 20 ? 0 : 3), 28, 1, 4, ink.shade);
  }
};

/** Little symmetrical creatures, never the same twice. */
const critters: Scene = (g, ink, random) => {
  const inks = [ink.accent, ink.near, ink.bottom];
  for (let row = 0; row < 3; row++) for (let column = 0; column < 4; column++) {
    const x = 2 + column * 10 - (column > 1 ? 1 : 0);
    const y = 21 + row * 6;
    const color = random() < 0.12 ? ink.glow : inks[row];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) {
      const solid = (i > 1 && j > 0 && j < 4) || random() < 0.45;
      const eye = i === 2 && j === 2;
      if (solid && !eye) {
        g.set(x + i, y + j, color);
        g.set(x + 6 - i, y + j, color);
      }
    }
  }
  sky(g, ink.bottom, 37, 43);
};

const equalizer: Scene = (g, ink, random) => {
  const phase = random() * 6;
  for (let column = 0; column < 10; column++) {
    const level = Math.round(2 + 3 * (1 + Math.sin(phase + column * 0.8)) + random() * 2);
    for (let i = 0; i < 9; i++) {
      if (i < level) g.rect(column * 4 + 1, 38 - i * 2, 3, 1, i > 6 ? ink.glow : i > 3 ? ink.accent : ink.bottom);
      else if (i === level + 1) g.rect(column * 4 + 1, 38 - i * 2, 3, 1, ink.near);
      else g.rect(column * 4 + 1, 38 - i * 2, 3, 1, ink.haze);
    }
  }
};

/* ─── Opera ─────────────────────────────────────────────────────────── */

const DIVA = [
  "......##", "......##", ".......#", "#....###", "##..####", ".#######", "...#####", "......##", ".....o##",
  ".....###", "....o###", "....####", "...o####", "..o#####", ".#######",
];

const curtain: Scene = (g, ink, random) => {
  const folds = [mix(ink.bottom, ink.dark, 0.35), ink.bottom, mix(ink.bottom, ink.accent, 0.18), ink.bottom];
  g.disc(19.5, 31, 10, ink.haze);
  g.disc(19.5, 31, 7.5, ink.far);
  g.mirror(DIVA, 12, 23, { "#": ink.accent, o: ink.shade });
  g.rect(0, 38, COLUMNS, 2, ink.shade);
  g.rect(0, 38, COLUMNS, 1, ink.accent);
  const tie = between(random, 30, 32);
  for (let y = 19; y < 39; y++) {
    const width = y <= tie ? 15 - (y - 19) * 0.75 : 15 - (tie - 19) * 0.75 + (y - tie) * 0.45;
    for (let x = 0; x < width; x++) {
      const fold = folds[Math.floor((x / width) * 9) % 4];
      g.set(x, y, y === tie ? ink.accent : fold);
      g.set(39 - x, y, y === tie ? ink.accent : fold);
    }
  }
  for (let x = 0; x < COLUMNS; x++) {
    const drop = 3 + Math.round(2.4 * Math.sin((((x % 10) + 0.5) / 10) * Math.PI));
    g.rect(x, 18, 1, drop, folds[x % 4]);
    g.set(x, 18 + drop, ink.accent);
  }
};

const COMEDY = ["#######", "#######", "##ooo##", "#ooooo#", "#o###o#", "#######", "#oo####", "#oooooo", "##ooooo", ".##oooo", "..#####", "....###"];
const TRAGEDY = ["#######", "#######", "#o###o#", "#ooooo#", "##ooo##", "#######", "####ooo", "##ooooo", "##oo###", ".#o####", "..#####", "....###"];

const masks: Scene = (g, ink, random) => {
  sky(g, ink.haze);
  const [first, second] = random() < 0.5 ? [COMEDY, TRAGEDY] : [TRAGEDY, COMEDY];
  // Ribbons.
  for (let i = 0; i < 17; i++) {
    const wave = Math.round(Math.sin(i * 0.7) * 1.2);
    g.rect(3 + wave, 23 + i, 2, 1, ink.bottom);
    g.rect(35 - wave, 23 + i, 2, 1, ink.bottom);
  }
  g.mirror(second, 20, 26, { "#": ink.near, o: ink.top });
  g.mirror(first, 6, 21, { "#": ink.accent, o: ink.dark });
  g.rect(6, 21, 14, 1, ink.glow);
};

const theatre: Scene = (g, ink, random) => {
  const wall = mix(ink.top, ink.bottom, 0.45);
  g.rect(0, 25, COLUMNS, 15, wall);
  for (const y of [25, 33]) {
    for (let x = 1; x < COLUMNS; x += 8) {
      g.panel(x, y, 6, 6, ink.dark);
      g.rect(x, y + 3, 6, 3, ink.dark);
      g.rect(x, y, 1, 4, ink.bottom);
      g.rect(x + 5, y, 1, 4, ink.bottom);
      for (const seat of [1, 3]) if (random() < 0.75) {
        g.rect(x + seat, y + 3, 2, 3, random() < 0.45 ? ink.glow : ink.shade);
      }
    }
    g.rect(0, y + 5, COLUMNS, 2, ink.accent);
    for (let x = 1; x < COLUMNS; x += 2) g.set(x, y + 6, ink.shade);
    g.rect(0, y + 7, COLUMNS, 1, ink.bottom);
  }
  // Chandelier.
  g.rect(19, 19, 2, 1, ink.shade);
  g.rect(13, 21, 14, 1, ink.accent);
  g.rect(15, 23, 10, 1, ink.accent);
  g.rect(18, 20, 4, 5, ink.accent);
  g.rect(19, 25, 2, 1, ink.glow);
  for (const x of [12, 15, 24, 27]) {
    g.set(x, 20, ink.light);
    g.set(x, 19, ink.glow);
    g.set(x, 22, ink.shade);
  }
};

const VIOLIN = [3, 5, 6, 6, 6, 6, 5, 6, 3, 3, 3, 5, 4, 5, 5, 4, 2];

const violin: Scene = (g, ink, random) => {
  sky(g, ink.haze);
  g.profile(VIOLIN, 4, 32, ink.accent, ink.shade);
  for (const y of [30, 34]) g.rect(11, y, 3, 1, ink.dark);
  g.rect(5, 31, 4, 3, ink.bottom);
  g.rect(10, 30, 1, 5, ink.pale);
  g.rect(17, 31, 17, 3, ink.bottom);
  g.rect(9, 32, 25, 1, ink.pale);
  g.panel(33, 30, 4, 4, ink.accent);
  g.rect(36, 29, 2, 3, ink.accent);
  for (const [x, y] of [[33, 29], [35, 34]]) g.set(x, y, ink.bottom);
  const left = between(random, 2, 5);
  g.rect(left, 22, 32, 1, ink.accent);
  g.rect(left + 1, 24, 30, 1, ink.light);
  g.rect(left, 22, 3, 3, ink.bottom);
  g.rect(left + 31, 22, 1, 3, ink.accent);
};

/* ─── Gothic ────────────────────────────────────────────────────────── */

const BAT = ["#.....#", "##.#.##", "#######", ".#.#.#."];

function moonlight(g: Grid, ink: Inks, x: number, y: number, r: number) {
  g.disc(x, y, r + 2, ink.haze);
  g.disc(x, y, r, ink.accent);
  for (const [i, j, size] of [[-0.4, -0.3, 0.22], [0.35, 0.1, 0.16], [-0.1, 0.5, 0.14]]) {
    g.disc(x + i * r, y + j * r, size * r, mix(ink.accent, ink.dark, 0.2));
  }
}

const cathedral: Scene = (g, ink, random) => {
  stars(g, ink.far, random, 8);
  moonlight(g, ink, random() < 0.5 ? 8 : 31, 25, 5);
  const stone = ink.bottom;
  const tower = (x: number) => {
    for (let j = 0; j < 9; j++) g.rect(x + 3 - Math.floor(j / 3), 19 + j, 1 + Math.floor(j / 3) * 2, 1, stone);
    g.rect(x, 28, 7, 12, stone);
    for (const i of [0, 6]) g.rect(x + i, 26, 1, 2, stone);
    g.rect(x + 3, 30, 1, 4, ink.glow);
  };
  tower(10);
  tower(23);
  for (let j = 0; j < 5; j++) g.rect(19 - j, 25 + j, 2 + j * 2, 1, stone);
  g.rect(16, 29, 8, 11, stone);
  g.disc(19.5, 31.5, 2.2, ink.accent);
  g.rect(19, 29, 2, 6, ink.shade);
  g.rect(17, 31, 6, 2, ink.shade);
  g.rect(19, 31, 2, 2, ink.glow);
  g.rect(18, 37, 4, 3, ink.dark);
  g.rect(19, 36, 2, 1, ink.dark);
  for (const x of [4, 30]) {
    g.rect(x, 34, 6, 6, stone);
    for (const i of [0, 2, 4]) g.set(x + i, 33, stone);
    g.rect(x + 2, 36, 1, 2, ink.accent);
  }
  g.sprite(BAT, between(random, 1, 4), 20, { "#": ink.near });
  g.sprite(BAT, between(random, 31, 33), 21, { "#": ink.near });
};

const TREE = [
  "#...#....#..", ".#..#...#..#", ".##.##.##.#.", "...#.#.#.#..", "#...####....", ".##..##...##", "...#.##.##..", "....####....",
  ".....##.....", ".....##.....", ".....##.....", ".....###....", "....####....", "...######...",
];
const CROSS = ["..##..", "..##..", "######", "######", "..##..", "..##..", "..##..", "..##.."];

const graveyard: Scene = (g, ink, random) => {
  stars(g, ink.far, random, 6);
  moonlight(g, ink, between(random, 17, 24), 27, 7);
  const right = random() < 0.5;
  g.sprite(TREE, right ? 27 : 1, 24, { "#": ink.bottom }, right);
  g.sprite(CROSS, right ? 3 : 31, 30, { "#": ink.near });
  for (const x of [between(random, 12, 14), between(random, 21, 23)]) {
    const y = between(random, 31, 33);
    g.panel(x, y, 6, 9, ink.near);
    g.rect(x + 5, y + 1, 1, 8, ink.far);
    g.rect(x + 2, y + 2, 1, 4, ink.dark);
    g.rect(x + 1, y + 3, 3, 1, ink.dark);
  }
  for (let x = 0; x < COLUMNS; x++) {
    g.rect(x, 38 - (Math.sin(x * 0.5) > 0.3 ? 1 : 0), 1, 3, ink.bottom);
    if (random() < 0.2) g.set(x, 36, ink.bottom);
  }
};

const RAVEN = [
  "....####........", "..###o###.......", "#########.......", ".#..######......", "....########....", "....##########..",
  ".....##########.", "......##########", ".......####.####", "........##....##", "........#.#.....", ".......##.##....",
];

const raven: Scene = (g, ink, random) => {
  const flip = random() < 0.5;
  moonlight(g, ink, 20, 28, 9);
  g.sprite(RAVEN, 12, 23, { "#": ink.dark, o: pick([ink.light, ink.bottom], random) }, flip);
  for (let x = 0; x < COLUMNS; x++) {
    const i = flip ? 39 - x : x;
    const y = 35 + Math.round(Math.sin(i * 0.22) * 1.2);
    g.rect(x, y, 1, i > 26 ? 3 : i > 12 ? 2 : 1, ink.bottom);
  }
  for (const [x, dx, height] of [[5, -1, 6], [9, 1, 4], [30, 1, 8], [35, -1, 5]]) {
    for (let j = 0; j < height; j++) g.set((flip ? 39 - x : x) + dx * (flip ? -1 : 1) * Math.floor(j / 2), 35 - j, ink.bottom);
  }
};

const candles: Scene = (g, ink, random) => {
  const flame = (x: number, y: number) => {
    g.disc(x, y - 2, 4, ink.haze);
    g.rect(x, y - 4, 1, 1, ink.accent);
    g.rect(x - 1, y - 3, 3, 2, ink.accent);
    g.rect(x, y - 2, 1, 2, ink.glow);
  };
  const tops = [[8, between(random, 26, 28)], [20, between(random, 23, 24)], [32, between(random, 26, 28)]];
  for (const [x, y] of tops) flame(x, y);
  for (const [x, y] of tops) {
    const base = x === 20 ? 30 : 32;
    g.rect(x - 1, y, 3, base - y, mix(ink.pale, ink.dark, 0.2));
    g.rect(x + 1, y, 1, base - y, mix(ink.pale, ink.dark, 0.45));
    g.set(x - 2, y + between(random, 1, 2), mix(ink.pale, ink.dark, 0.2));
    g.rect(x - 3, base, 7, 1, ink.near);
    g.rect(x - 2, base + 1, 5, 1, ink.bottom);
  }
  // Arms, stem and foot.
  g.rect(8, 34, 1, 1, ink.bottom);
  g.rect(8, 35, 25, 1, ink.bottom);
  g.rect(32, 34, 1, 1, ink.bottom);
  g.rect(19, 32, 3, 8, ink.bottom);
  g.panel(18, 34, 5, 3, ink.near);
  g.rect(15, 39, 11, 1, ink.near);
};

const BIG_BAT = [
  "..............#...", "...##.........##..",
  "..#####.......####", ".########.....####",
  "##########....#o##", "###########...####",
  "##################", "##################",
  "##.####.##########", "#...##...#..######",
  "#...#........#####", ".............#####",
  "..............####", "...............#..",
];

const vampire: Scene = (g, ink, random) => {
  moonlight(g, ink, 19.5, 29, 9);
  g.mirror(BIG_BAT, 2, between(random, 22, 24), { "#": ink.bottom, o: ink.glow });
  for (let x = 0; x < COLUMNS; x++) {
    const roof = x % 9;
    g.rect(x, 39 - (roof < 5 ? Math.min(roof, 4 - roof) : 0), 1, 3, ink.bottom);
  }
};

const HORNS = [
  "##........##", "##........##", "##........##", "##........##", "##........##", "##.##.##.##.", "##.##.##.##.", "##.##.##.##.",
  "###########.", "##oooooo###.", "#ooooooo###.", "##########..", ".#########..", "..#######...", "..#######...", "..#######...", "..#######...",
];

const undead: Scene = (g, ink, random) => {
  stars(g, ink.far, random, 8);
  g.disc(20, 30, 10, ink.haze);
  const skin = pick([ink.accent, ink.pale], random);
  g.sprite(HORNS, 14, 22, { "#": skin, o: mix(skin, ink.dark, 0.3) }, random() < 0.5);
  for (const [x, y] of [[3, 30], [30, 31]]) {
    g.panel(x, y, 7, 10, ink.near);
    g.rect(x + 3, y + 2, 1, 5, ink.dark);
    g.rect(x + 2, y + 3, 3, 1, ink.dark);
  }
  for (let x = 0; x < COLUMNS; x++) {
    const mound = Math.max(0, 3 - Math.abs(x - 19.5) / 3.5);
    g.rect(x, Math.round(38.5 - mound), 1, 5, ink.bottom);
    if (random() < 0.15) g.set(x, Math.round(37.5 - mound), ink.bottom);
  }
};

/* ─── Choosing ──────────────────────────────────────────────────────── */

const OPERA_PALETTES: Palette[] = [
  { top: "#240c15", topInk: "#f8e6cf", bottom: "#8e1b2b", bottomInk: "#fbe9d3", accent: "#e2c79a" },
  { top: "#0d1f20", topInk: "#f2e7cd", bottom: "#17594f", bottomInk: "#f4ecd6", accent: "#e0c792" },
  { top: "#171330", topInk: "#f1e6d6", bottom: "#443493", bottomInk: "#f3ebff", accent: "#ecc9a6" },
];

const GOTHIC_PALETTES: Palette[] = [
  { top: "#120d12", topInk: "#f3e2dc", bottom: "#7d1424", bottomInk: "#fbe6df", accent: "#e9dcc9" },
  { top: "#15111f", topInk: "#ece4f6", bottom: "#4d366e", bottomInk: "#f0e8fb", accent: "#c9b3f0" },
  { top: "#0d1412", topInk: "#dcebe0", bottom: "#235443", bottomInk: "#e2f2e6", accent: "#b5d98a" },
  { top: "#17181c", topInk: "#ecebe6", bottom: "#c9c5bb", bottomInk: "#17181c", accent: "#b3293a" },
];

export const THEMES = [
  {
    theme: "general",
    palettes: PALETTES,
    scenes: { sea, stage, cassette, city, critters, vinyl, mountains, boombox, desert, synth, ufo, skull, camp, guitar, speakers, equalizer },
  },
  { theme: "opera", palettes: OPERA_PALETTES, scenes: { curtain, masks, theatre, violin } },
  { theme: "gothic", palettes: GOTHIC_PALETTES, scenes: { cathedral, graveyard, raven, candles, vampire, undead } },
] as const;

export const SCENES = THEMES.flatMap(({ palettes, scenes }) =>
  Object.entries(scenes).map(([name, scene]) => ({ name, scene: scene as Scene, palettes }))
);

export const PIXEL_VIEW_BOX = `0 0 ${COLUMNS} ${ROWS}`;

export function drawScene(scene: Scene, palette: Palette, random: Random) {
  const g = new Grid();
  scene(g, inksOf(palette), random);
  g.ground(palette.bottom);
  return g.shapes();
}

/**
 * Each night draws its own scene. The colours follow the band, except that opera
 * and gothic scenes bring theirs, where the band again always gets the same ones.
 * A chosen scene replaces the drawn lot; one that no longer exists is ignored.
 */
export function pixelArt(band: string, night: string, chosen?: string | null): { palette: Palette; shapes: Shape[] } {
  const random = randomFrom(`${band}|${night}`);
  const lot = pick(SCENES, random);
  const { scene, palettes } = SCENES.find(({ name }) => name === chosen) ?? lot;
  const palette = pick(palettes, randomFrom(band));
  return { palette, shapes: drawScene(scene, palette, random) };
}
