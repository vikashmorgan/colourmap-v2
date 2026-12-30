/**
 * What the communists' mosaics show (docs/specs/drive-communist-insides.md): suns with a star, robots at
 * work, rockets, planets, all drawn in flat shapes with a dark line round them, so that they still read
 * when `mosaic` (room.ts) lays them in small stones. Asked 2026-12-29: "We're going to work with those
 * mosaics because they're absolutely amazing." Metres, x to the right, y DOWN from the top edge.
 */

import { odd, starLine } from './room';

type Pt = [number, number];
const TAU = Math.PI * 2;

export const TILE = {
  night: '#1f4449',
  sea: '#5f8f86',
  mint: '#9fc4b4',
  gold: '#dca23a',
  sun: '#f2c65c',
  cream: '#ecdab0',
  red: '#b8321c',
  brick: '#8a2a18',
  earth: '#5a1c12',
  orange: '#d0672a',
  olive: '#5f7a52',
  steel: '#6f8c8c',
  line: '#2a1a14',
  fire: '#ff8a30',
} as const;

export interface Figure {
  /** The ground it stands on, and how high it is, hat and all. */
  x: number;
  y: number;
  high: number;
  suit: string;
  plate?: string;
  hat?: 'dome' | 'cap' | 'helmet' | 'ushanka';
  face?: 'lens' | 'visor' | 'two';
  /** Elbow and hand of the arm at the left of the picture, then of the one at the right; in tenths of `high`, from the feet, y up. */
  arms: [[Pt, Pt], [Pt, Pt]];
  apron?: string;
  /** Asked 2026-12-29: "happy workers". A wide mouth, and eyes that laugh with it. */
  happy?: boolean;
}

export class Frieze {
  constructor(
    readonly c: CanvasRenderingContext2D,
    readonly w: number,
    readonly h: number,
  ) {}

  fill(colour: string | CanvasGradient, path: () => void) {
    this.c.fillStyle = colour;
    this.c.beginPath();
    path();
    this.c.fill();
  }

  poly(colour: string, ...p: Pt[]) {
    this.fill(colour, () => {
      p.forEach(([x, y], i) => {
        if (i) this.c.lineTo(x, y);
        else this.c.moveTo(x, y);
      });
      this.c.closePath();
    });
  }

  disc(colour: string, x: number, y: number, r: number) {
    this.fill(colour, () => this.c.arc(x, y, r, 0, TAU));
  }

  stroke(colour: string, wide: number, ...p: Pt[]) {
    const { c } = this;
    c.strokeStyle = colour;
    c.lineWidth = wide;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    for (const [i, [x, y]] of p.entries()) {
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
  }

  star(colour: string, x: number, y: number, r: number) {
    this.poly(colour, ...starLine(r).map((p): Pt => [x + p.x, y - p.y]));
  }

  sky(top: string = TILE.night, middle: string = TILE.sea, low: string = TILE.gold) {
    const g = this.c.createLinearGradient(0, 0, 0, this.h);
    g.addColorStop(0, top);
    g.addColorStop(0.55, middle);
    g.addColorStop(1, low);
    this.fill(g, () => this.c.rect(0, 0, this.w, this.h));
  }

  rays(x: number, y: number, far: number, count: number, colour: string = TILE.gold) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU;
      this.fill(colour, () => {
        this.c.moveTo(x, y);
        this.c.arc(x, y, far, a, a + TAU / count / 2);
      });
    }
  }

  /** The sun of the communists, a star in it. */
  sun(x: number, y: number, r: number) {
    this.disc(TILE.line, x, y, r * 1.07);
    this.disc(TILE.sun, x, y, r);
    this.disc(TILE.red, x, y, r * 0.8);
    this.star(TILE.sun, x, y, r * 0.68);
  }

  stars(from: number, to: number, low: number, count: number, seed = 0) {
    for (let i = 0; i < count; i++)
      this.star(
        i % 4 ? TILE.cream : TILE.sun,
        from + odd(i, seed + 1) * (to - from),
        odd(i, seed + 2) * low,
        0.08 + 0.1 * odd(i, seed + 3),
      );
  }

  /** Two ridges along the whole of it. */
  hills(far: number, near: number, a: string = TILE.brick, b: string = TILE.earth) {
    const ridge = (level: number, swell: number, k: number): Pt[] => {
      const p: Pt[] = [[0, this.h]];
      for (let x = 0; x <= this.w + 0.01; x += this.w / Math.ceil(this.w / 0.5))
        p.push([x, level + swell * (Math.sin(x * 0.62 + k) + 0.5 * Math.sin(x * 1.45 + k * 3))]);
      p.push([this.w, this.h]);
      return p;
    };
    this.poly(a, ...ridge(far, 0.28, 1));
    this.poly(b, ...ridge(near, 0.12, 4));
  }

  /** The way of a ship among the planets: a thin gold line. */
  orbit(
    x: number,
    y: number,
    rx: number,
    ry: number,
    turn: number,
    wide = 0.09,
    colour: string = TILE.sun,
  ) {
    const { c } = this;
    c.strokeStyle = colour;
    c.lineWidth = wide;
    c.beginPath();
    c.ellipse(x, y, rx, ry, turn, 0, TAU);
    c.stroke();
  }

  planet(x: number, y: number, r: number, bands: string[], ring?: string) {
    const { c } = this;
    const half = (from: number) => {
      if (!ring) return;
      for (const [s, k, t] of [
        [TILE.line, 1.92, 0.5],
        [ring, 1.92, 0.36],
        [TILE.line, 1.9, 0.05],
      ] as const) {
        c.strokeStyle = s;
        c.lineWidth = r * t;
        c.beginPath();
        c.ellipse(x, y, r * k, r * k * 0.3, -0.35, from, from + Math.PI);
        c.stroke();
      }
    };
    half(Math.PI);
    this.disc(TILE.line, x, y, r * 1.06);
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.clip();
    c.translate(x, y);
    c.rotate(-0.35);
    bands.forEach((s, i) => {
      this.fill(s, () =>
        c.rect(-r, -r + (i * 2 * r) / bands.length, 2 * r, (2 * r) / bands.length + 0.01),
      );
    });
    c.restore();
    half(0);
  }

  rocket(x: number, foot: number, high: number, fire = 0, lean = 0) {
    const { c } = this;
    const u = high / 10;
    c.save();
    c.translate(x, foot);
    c.rotate(lean);
    for (const [s, t] of [
      [TILE.sun, 1],
      [TILE.orange, 0.66],
      [TILE.cream, 0.3],
    ] as const)
      if (fire)
        this.fill(s, () => {
          c.moveTo(-0.9 * u * t, -0.3 * u);
          c.quadraticCurveTo(-1.6 * u * t, fire * 0.5 * u, 0, fire * u * (0.4 + 0.6 * t));
          c.quadraticCurveTo(1.6 * u * t, fire * 0.5 * u, 0.9 * u * t, -0.3 * u);
        });
    for (const s of [-1, 1])
      this.poly(TILE.red, [s * 0.9 * u, -3.4 * u], [s * 2.2 * u, 0], [s * 0.7 * u, -0.8 * u]);
    const hull = (g: number) => () => {
      c.moveTo(0, (-10 - g) * u);
      c.quadraticCurveTo((1.6 + g) * u, -7 * u, (1.05 + g) * u, -0.2 * u);
      c.lineTo((-1.05 - g) * u, -0.2 * u);
      c.quadraticCurveTo((-1.6 - g) * u, -7 * u, 0, (-10 - g) * u);
    };
    this.fill(TILE.line, hull(0.16));
    this.fill(TILE.cream, hull(0));
    c.save();
    c.beginPath();
    hull(0)();
    c.clip();
    this.fill(TILE.red, () => c.rect(-2 * u, -10.2 * u, 4 * u, 2.6 * u));
    this.fill(TILE.red, () => c.rect(-2 * u, -2.6 * u, 4 * u, 0.7 * u));
    c.restore();
    this.disc(TILE.line, 0, -5.9 * u, 0.62 * u);
    this.disc(TILE.mint, 0, -5.9 * u, 0.44 * u);
    this.star(TILE.red, 0, -4 * u, 0.6 * u);
    c.restore();
  }

  gear(x: number, y: number, r: number, colour: string, teeth = 12) {
    const p: Pt[] = [];
    for (let i = 0; i < teeth * 4; i++) {
      const a = ((i - 0.5) / (teeth * 4)) * TAU;
      const d = i % 4 < 2 ? r : r * 0.8;
      p.push([x + Math.cos(a) * d, y + Math.sin(a) * d]);
    }
    this.poly(colour, ...p);
    this.disc(TILE.line, x, y, r * 0.42);
    this.disc(TILE.sun, x, y, r * 0.3);
  }

  chimneys(x: number, foot: number, highs: number[], colour: string = TILE.olive) {
    highs.forEach((t, i) => {
      const at = x + i * 0.95;
      this.poly(
        TILE.line,
        [at - 0.07, foot],
        [at + 0.07, foot - t - 0.07],
        [at + 0.63, foot - t - 0.07],
        [at + 0.77, foot],
      );
      this.poly(colour, [at, foot], [at + 0.13, foot - t], [at + 0.57, foot - t], [at + 0.7, foot]);
      this.poly(
        TILE.cream,
        [at + 0.11, foot - t + 0.55],
        [at + 0.13, foot - t + 0.25],
        [at + 0.57, foot - t + 0.25],
        [at + 0.59, foot - t + 0.55],
      );
      for (let q = 0; q < 4; q++)
        this.disc(
          q % 2 ? TILE.cream : TILE.mint,
          at + 0.4 + q * 0.42,
          foot - t - 0.3 - q * 0.26,
          0.22 + q * 0.07,
        );
    });
  }

  /** The wheel over a mine. */
  headframe(x: number, foot: number, high: number) {
    for (const [s, t] of [
      [TILE.line, 0.34],
      [TILE.steel, 0.2],
    ] as const) {
      this.stroke(s, t, [x - high * 0.3, foot], [x, foot - high], [x + high * 0.3, foot]);
      for (const q of [0.3, 0.6])
        this.stroke(
          s,
          t,
          [x - high * 0.3 * (1 - q), foot - high * q],
          [x + high * 0.3 * (1 - q), foot - high * q],
        );
    }
    this.gear(x, foot - high, high * 0.24, TILE.red, 10);
  }

  robot(f: Figure) {
    const { c } = this;
    const u = f.high / 10;
    const at = ([x, y]: Pt): Pt => [f.x + x * u, f.y - y * u];
    const plate = f.plate ?? TILE.cream;
    const block = (
      s: string,
      g: number,
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      r = 0.25,
    ) =>
      this.fill(s, () =>
        c.roundRect(
          f.x + (x0 - g) * u,
          f.y - (y1 + g) * u,
          (x1 - x0 + 2 * g) * u,
          (y1 - y0 + 2 * g) * u,
          r * u,
        ),
      );
    // Legs, body, arms: first all in the dark line, a little larger, then in colour.
    for (const [s, g] of [
      [TILE.line, 0.17],
      [f.suit, 0],
    ] as const) {
      for (const q of [-1, 1])
        this.stroke(s, (1.25 + 2 * g) * u, at([q * 0.75, 3.4]), at([q * 0.95, 0.5]));
      this.poly(
        s,
        at([-1.75 - g, 6.75 + g]),
        at([1.75 + g, 6.75 + g]),
        at([1.4 + g, 3 - g]),
        at([-1.4 - g, 3 - g]),
      );
      f.arms.forEach(([elbow, hand], i) => {
        const q = i ? 1 : -1;
        this.stroke(s, (0.95 + 2 * g) * u, at([q * 1.55, 6.3]), at(elbow), at(hand));
      });
    }
    for (const q of [-1, 1]) block(TILE.line, 0, q * 0.95 - 0.8, 0, q * 0.95 + 0.8, 0.75);
    if (f.apron)
      this.poly(f.apron, at([-0.95, 6.1]), at([0.95, 6.1]), at([1.2, 2.2]), at([-1.2, 2.2]));
    block(TILE.line, 0, -1.4, 3.5, 1.4, 3.9, 0.05);
    this.star(TILE.sun, ...at([0, 3.7]), 0.36 * u);
    for (const [, hand] of f.arms) {
      this.disc(TILE.line, ...at(hand), 0.66 * u);
      this.disc(plate, ...at(hand), 0.5 * u);
    }
    // The box of dials.
    if (!f.apron) {
      block(TILE.cream, 0, -0.85, 4.7, 0.85, 5.7, 0.1);
      this.disc(TILE.red, ...at([-0.38, 5.2]), 0.28 * u);
      this.disc(TILE.line, ...at([0.38, 5.2]), 0.28 * u);
    }
    if (f.hat === 'dome') {
      this.disc(TILE.line, ...at([0, 8.25]), 1.75 * u);
      this.disc(TILE.mint, ...at([0, 8.25]), 1.55 * u);
    } else block(TILE.line, 0, -0.45, 6.6, 0.45, 7.3, 0.05);
    for (const q of [-1, 1]) block(TILE.red, 0, q * 1.08 - 0.2, 7.75, q * 1.08 + 0.2, 8.55, 0.15);
    block(TILE.line, 0.14, -0.95, 7.15, 0.95, 8.95, 0.35);
    block(plate, 0, -0.95, 7.15, 0.95, 8.95, 0.3);
    if (f.face === 'visor') {
      block(TILE.line, 0, -0.75, 7.85, 0.75, 8.5, 0.2);
      block(TILE.fire, 0, -0.55, 8.02, 0.55, 8.33, 0.1);
    } else if (f.face === 'two')
      for (const q of [-0.42, 0.42]) {
        if (f.happy) {
          this.stroke(
            TILE.line,
            0.24 * u,
            at([q - 0.27, 8.12]),
            at([q, 8.45]),
            at([q + 0.27, 8.12]),
          );
          continue;
        }
        this.disc(TILE.line, ...at([q, 8.2]), 0.38 * u);
        this.disc(TILE.fire, ...at([q, 8.2]), 0.2 * u);
      }
    else {
      this.disc(TILE.line, ...at([0, 8.2]), 0.58 * u);
      this.disc(TILE.fire, ...at([0, 8.2]), 0.3 * u);
    }
    if (f.happy) {
      this.fill(TILE.line, () => {
        c.moveTo(...at([-0.72, 7.82]));
        c.quadraticCurveTo(...at([0, 7.62]), ...at([0.72, 7.82]));
        c.quadraticCurveTo(...at([0, 6.72]), ...at([-0.72, 7.82]));
      });
      this.fill(TILE.cream, () => {
        c.moveTo(...at([-0.5, 7.68]));
        c.quadraticCurveTo(...at([0, 7.54]), ...at([0.5, 7.68]));
        c.quadraticCurveTo(...at([0, 7.18]), ...at([-0.5, 7.68]));
      });
    } else
      for (const q of [-0.36, 0, 0.36]) block(TILE.line, 0, q - 0.09, 7.3, q + 0.09, 7.62, 0.02);
    if (f.hat === 'cap') {
      this.poly(TILE.line, at([-1.35, 9.0]), at([-1.6, 9.75]), at([1.6, 9.75]), at([1.35, 9.0]));
      this.poly(TILE.olive, at([-1.2, 9.25]), at([-1.42, 9.62]), at([1.42, 9.62]), at([1.2, 9.25]));
      this.star(TILE.red, ...at([0, 9.35]), 0.34 * u);
    }
    if (f.hat === 'helmet') {
      this.fill(TILE.line, () => c.arc(...at([0, 8.85]), 1.3 * u, Math.PI, 0));
      this.fill(TILE.gold, () => c.arc(...at([0, 8.92]), 1.08 * u, Math.PI, 0));
      this.disc(TILE.cream, ...at([0, 9.45]), 0.32 * u);
    }
    if (f.hat === 'ushanka') {
      block(TILE.line, 0, -1.35, 8.75, 1.35, 9.8, 0.3);
      for (const q of [-1, 1]) block(TILE.line, 0, q * 1.2 - 0.3, 7.6, q * 1.2 + 0.3, 9.2, 0.2);
      block(TILE.brick, 0, -1.15, 8.95, 1.15, 9.6, 0.25);
      this.star(TILE.sun, ...at([0, 9.27]), 0.34 * u);
    }
  }

  /** The heart of a ship, lying: its bell at the left, its cap at the right, `long` from end to end. */
  reactor(x: number, y: number, long: number, turn: number) {
    const { c } = this;
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    const u = long / 10;
    const bell = (g: number): Pt[] => [
      [-2.9 * u, (-0.6 - g) * u],
      [(-5 - g) * u, (-1.55 - g) * u],
      [(-5 - g) * u, (1.55 + g) * u],
      [-2.9 * u, (0.6 + g) * u],
    ];
    this.poly(TILE.line, ...bell(0.16));
    this.poly(TILE.orange, ...bell(0));
    for (const q of [0.3, 0.7])
      this.stroke(
        TILE.brick,
        0.14 * u,
        [(-2.9 - 2.1 * q) * u, (-0.6 - 0.95 * q) * u],
        [(-2.9 - 2.1 * q) * u, (0.6 + 0.95 * q) * u],
      );
    const hull = (g: number) => () => {
      c.moveTo((-3 - g) * u, (-1.15 - g) * u);
      c.lineTo(3 * u, (-1.15 - g) * u);
      c.quadraticCurveTo((5.1 + g) * u, (-0.9 - g) * u, (5.1 + g) * u, 0);
      c.quadraticCurveTo((5.1 + g) * u, (0.9 + g) * u, 3 * u, (1.15 + g) * u);
      c.lineTo((-3 - g) * u, (1.15 + g) * u);
    };
    this.fill(TILE.line, hull(0.16));
    this.fill(TILE.cream, hull(0));
    c.save();
    c.beginPath();
    hull(0)();
    c.clip();
    this.fill(TILE.red, () => c.rect(2.7 * u, -2 * u, 3 * u, 4 * u));
    for (const q of [-2.7, -1.6, 1.9])
      this.fill(TILE.sea, () => c.rect(q * u, -2 * u, 0.4 * u, 4 * u));
    c.restore();
    this.disc(TILE.line, 0.25 * u, 0, 0.98 * u);
    this.disc(TILE.fire, 0.25 * u, 0, 0.8 * u);
    this.disc(TILE.sun, 0.25 * u, 0, 0.5 * u);
    c.restore();
  }

  /** A hammer, a pick or a spanner, from the hand (metres), `long`, turned by `turn` from upright. */
  tool(kind: 'hammer' | 'pick' | 'spanner', x: number, y: number, long: number, turn: number) {
    const { c } = this;
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    const u = long / 6;
    this.stroke(TILE.line, 0.8 * u, [0, 1.2 * u], [0, -4.8 * u]);
    this.stroke(TILE.gold, 0.44 * u, [0, 1.2 * u], [0, -4.8 * u]);
    if (kind === 'hammer') {
      this.fill(TILE.line, () => c.rect(-1.7 * u, -6 * u, 3.4 * u, 1.8 * u));
      this.fill(TILE.steel, () => c.rect(-1.45 * u, -5.75 * u, 2.9 * u, 1.3 * u));
    } else if (kind === 'pick') {
      for (const [s, t] of [
        [TILE.line, 0.95],
        [TILE.steel, 0.55],
      ] as const) {
        c.strokeStyle = s;
        c.lineWidth = t * u;
        c.beginPath();
        c.moveTo(-2.9 * u, -3.7 * u);
        c.quadraticCurveTo(0, -6.3 * u, 2.9 * u, -3.7 * u);
        c.stroke();
      }
    } else {
      this.disc(TILE.steel, 0, -5.2 * u, 1.1 * u);
      this.disc(TILE.line, 0, -5.6 * u, 0.55 * u);
    }
    c.restore();
  }
}

/** Both arms by the numbers most of them share. */
export const ARMS = {
  /** One hand up to the star, the other at the side. */
  rightUp: [
    [
      [-2.4, 4.7],
      [-1.9, 3.2],
    ],
    [
      [2.7, 7.2],
      [3.5, 9.6],
    ],
  ],
  leftUp: [
    [
      [-2.7, 7.2],
      [-3.5, 9.6],
    ],
    [
      [2.4, 4.7],
      [1.9, 3.2],
    ],
  ],
  salute: [
    [
      [-2.9, 7.0],
      [-1.15, 8.7],
    ],
    [
      [2.3, 4.7],
      [1.9, 3.1],
    ],
  ],
  bothUp: [
    [
      [-2.8, 7.4],
      [-2.6, 9.8],
    ],
    [
      [2.8, 7.4],
      [2.6, 9.8],
    ],
  ],
  give: [
    [
      [-2.3, 4.6],
      [-1.8, 3.2],
    ],
    [
      [2.8, 5.4],
      [4.5, 6.2],
    ],
  ],
} satisfies Record<string, Figure['arms']>;

/**
 * The wall of the pit, `w` round and `h` high: from the mine, over the works, to the launch in the middle
 * and on to the planets. `middle` is where the back of the room is.
 */
export function longWay(f: Frieze) {
  const { w, h } = f;
  const mid = w / 2;
  const T = TILE;
  f.sky();
  // Out at the right the sky is night.
  const g = f.c.createLinearGradient(mid + 5, 0, w - 4, 0);
  g.addColorStop(0, 'rgba(31,68,73,0)');
  g.addColorStop(1, 'rgba(24,52,60,1)');
  f.fill(g, () => f.c.rect(mid + 5, 0, w, h));
  const sun: Pt = [mid - 3.2, h * 0.38];
  f.rays(...sun, 8.4, 34);
  f.rays(3.4, h * 0.5, 4.4, 26, T.orange);
  f.rays(w - 13.6, h * 0.45, 4.2, 24, '#2f6268');
  f.stars(mid + 1, w, h * 0.62, 90, 3);
  // One gold way runs from the mine to the last planet.
  for (const [s, t] of [
    [T.line, 0.2],
    [T.sun, 0.11],
  ] as const)
    f.stroke(
      s,
      t,
      ...Array.from({ length: 160 }, (_, i): Pt => {
        const x = (i / 159) * w;
        return [x, h * (0.3 + 0.17 * Math.sin(x * 0.42 + 1.2))];
      }),
    );
  f.hills(h * 0.76, h * 0.9);
  // Left: the mine and the works.
  f.sun(3.4, h * 0.5, 0.95);
  f.headframe(1.2, h * 0.86, 3.1);
  f.robot({
    x: 5.4,
    y: h * 1.0,
    high: 4.3,
    suit: T.olive,
    plate: T.gold,
    hat: 'helmet',
    arms: ARMS.leftUp,
  });
  f.tool('pick', 5.4 - 3.5 * 0.43, h - 9.6 * 0.43, 2.0, -0.3);
  f.chimneys(7.6, h * 0.86, [2.4, 3.0, 2.6]);
  f.gear(11.6, h * 0.72, 0.95, T.steel);
  f.gear(12.9, h * 0.9, 0.62, T.gold, 9);
  f.robot({
    x: 14.6,
    y: h * 1.02,
    high: 4.5,
    suit: T.brick,
    plate: T.mint,
    hat: 'cap',
    face: 'two',
    apron: T.gold,
    arms: ARMS.rightUp,
  });
  f.tool('hammer', 14.6 + 3.5 * 0.45, h * 1.02 - 9.6 * 0.45, 1.7, 0.4);
  // The middle: the day it was all for.
  f.sun(...sun, 1.35);
  f.robot({ x: mid + 0.5, y: h * 1.05, high: 4.9, suit: T.orange, hat: 'dome', arms: ARMS.leftUp });
  f.rocket(mid + 4.1, h * 0.7, 3.2, 2.6);
  // Right: on, past the planets.
  f.robot({
    x: mid + 7.2,
    y: h * 1.04,
    high: 4.1,
    suit: T.steel,
    plate: T.cream,
    hat: 'ushanka',
    face: 'visor',
    arms: ARMS.salute,
  });
  f.planet(
    w - 13.6,
    h * 0.45,
    1.35,
    [T.gold, T.cream, T.orange, T.sun, T.brick, T.gold, T.cream],
    T.sun,
  );
  f.robot({
    x: w - 9.4,
    y: h * 1.03,
    high: 4.6,
    suit: T.orange,
    plate: T.mint,
    hat: 'dome',
    face: 'two',
    arms: ARMS.bothUp,
  });
  f.star(T.line, w - 9.4, h * 0.13, 0.62);
  f.star(T.sun, w - 9.4, h * 0.13, 0.48);
  f.planet(w - 6.0, h * 0.3, 0.62, [T.red, T.brick, T.orange, T.brick]);
  f.rocket(w - 4.4, h * 0.66, 2.3, 2.4, 0.75);
  f.planet(w - 1.6, h * 0.5, 0.9, [T.mint, T.sea, T.cream, T.sea, T.mint]);
}

/**
 * The end wall of the works, under its round roof. Asked 2026-12-29: "push the robo-communism mosaic of
 * workers, happy workers". Five carry the heart of a ship up to a golden sun; before them stands the whole
 * shift arm in arm, one line of light running from heart to heart and up into the sun.
 */
export function happyWorkers(f: Frieze) {
  const { w, h } = f;
  const T = TILE;
  f.sky(T.brick, T.orange, T.gold);
  const [x, y] = [w * 0.5, h * 0.235];
  f.rays(x, y, w, 44, T.sun);
  f.disc(T.orange, x, y, h * 0.25);
  f.rays(x, y, h * 0.25, 44, T.red);
  f.hills(h * 0.66, h * 0.8, T.sea, T.night);
  f.chimneys(0.5, h * 0.74, [3.2, 4.2, 3.7], T.olive);
  f.rocket(w * 0.235, h * 0.7, h * 0.36, 1.6);
  f.rocket(w - 2.0, h * 0.7, h * 0.36, 1.6);
  f.headframe(w - 5.0, h * 0.74, 3.0);
  // The sun itself, gold, a red star in it.
  f.disc(T.line, x, y, h * 0.176);
  f.disc(T.sun, x, y, h * 0.166);
  f.disc(T.cream, x, y, h * 0.137);
  f.star(T.line, x, y, h * 0.134);
  f.star(T.red, x, y, h * 0.111);
  // Those who carry.
  const high = h * 0.56;
  const lift = h * 0.565;
  const n = 5;
  const gap = w * 0.135;
  for (const back of [0, 1])
    for (let i = 0; i < n; i++) {
      if (i % 2 !== back) continue;
      f.robot({
        x: x + (i - (n - 1) / 2) * gap,
        y: lift + high * 0.985 - (i - 2) * 0.12,
        high,
        suit: [T.sea, T.brick, T.olive, T.red, T.steel][i],
        plate: [T.gold, T.mint, T.cream, T.gold, T.mint][i],
        hat: (['helmet', 'cap', 'helmet', 'ushanka', 'cap'] as const)[i],
        face: i === 2 ? 'lens' : 'two',
        apron: i % 2 ? T.gold : undefined,
        arms: [
          [
            [-2.3, 7.7],
            [-1.75, 9.9],
          ],
          [
            [2.3, 7.7],
            [1.75, 9.9],
          ],
        ],
        happy: true,
      });
    }
  f.reactor(x + 0.1, lift - 1.12, w * 0.6, -0.047);
  // The shift, arm in arm.
  const m = 8;
  const step = w / m;
  const tall = h * 0.42;
  for (const back of [0, 1])
    for (let i = 0; i < m; i++) {
      if (i % 2 !== back) continue;
      f.robot({
        x: (i + 0.5) * step,
        y: h + tall * 0.33 - 0.1 * Math.sin(i * 2.1),
        high: tall,
        suit: [T.brick, T.sea, T.earth, T.olive, T.red][i % 5],
        plate: [T.cream, T.gold, T.mint, T.cream][(i * 3) % 4],
        hat: (['cap', 'helmet', 'ushanka'] as const)[(i * 2) % 3],
        face: i % 3 === 1 ? 'lens' : 'two',
        arms: [
          [
            [-2.8, 5.5],
            [-3.5, 6.5],
          ],
          [
            [2.8, 5.5],
            [3.5, 6.5],
          ],
        ],
        happy: true,
      });
    }
  // One line of light, heart to heart.
  const line: Pt[] = [];
  for (let i = 0; i <= m * 12; i++) {
    const t = i / 12;
    line.push([t * step, h - tall * 0.2 - 0.13 * Math.cos((t - 0.5) * TAU)]);
  }
  for (const [s, t] of [
    [T.line, 0.36],
    [T.fire, 0.26],
    [T.sun, 0.16],
    [T.cream, 0.07],
  ] as const)
    f.stroke(s, t, ...line);
  for (let i = 0; i < m; i++) {
    const at: Pt = [(i + 0.5) * step, h - tall * 0.2 - 0.13];
    f.disc(T.line, ...at, 0.27);
    f.disc(T.sun, ...at, 0.21);
    f.disc(T.cream, ...at, 0.1);
  }
}
