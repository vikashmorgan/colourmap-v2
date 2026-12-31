/**
 * The boxes the teams speak from (docs/specs/drive-talk.md), painted on a flat canvas like the iron
 * plates of enamel.ts and from the same wear. The middle is always quiet: words stand there.
 */

import { enamel, hash, noise, PAD, sheetOf, wornAt } from '@/components/talk/enamel';
import { type Pt, rgbOf } from '@/lib/art/talk';
import type { TeamBox } from '@/lib/art/talk-teams';

type Ink = CanvasRenderingContext2D;
interface Job {
  x: Ink;
  w: number;
  h: number;
  /** Dots to a px. */
  d: number;
  seed: number;
  box: TeamBox;
}

const css = (hex: string, a = 1) => `rgba(${rgbOf(hex).join(',')},${a})`;

function trace(x: Ink, pts: readonly Pt[]) {
  x.beginPath();
  pts.forEach(([a, b], i) => {
    if (i) x.lineTo(a, b);
    else x.moveTo(a, b);
  });
  x.closePath();
}
function round(x: Ink, w: number, h: number, inset: number, r: number) {
  const [a, b, c, e] = [inset, inset, w - inset, h - inset];
  x.beginPath();
  x.moveTo(a + r, b);
  x.arcTo(c, b, c, e, r);
  x.arcTo(c, e, a, e, r);
  x.arcTo(a, e, a, b, r);
  x.arcTo(a, b, c, b, r);
  x.closePath();
}

/** Once round the box, a point every `step` px, each moved by `rough(side, along)`; side 0 is the top. */
export function ragged(
  w: number,
  h: number,
  step: number,
  rough: (side: number, along: number) => number,
): Pt[] {
  const pts: Pt[] = [];
  const run = (side: number, long: number, at: (s: number, r: number) => Pt) => {
    const n = Math.max(1, Math.round(long / step));
    for (let i = 0; i < n; i++) pts.push(at((i / n) * long, rough(side, i)));
  };
  run(0, w, (s, r) => [s, r]);
  run(1, h, (s, r) => [w - r, s]);
  run(2, w, (s, r) => [w - s, h - r]);
  run(3, h, (s, r) => [r, h - s]);
  return pts;
}

/** Points along a frame `inset` px inside, one every `gap` px, with the way they look out. */
export function along(w: number, h: number, inset: number, gap: number): [Pt, Pt][] {
  const out: [Pt, Pt][] = [];
  const side = (from: Pt, to: Pt, n: Pt) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const many = Math.max(1, Math.round(long / gap));
    for (let i = 0; i < many; i++) {
      const k = (i + 0.5) / many;
      out.push([[from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k], n]);
    }
  };
  const [a, b, c, e] = [inset, inset, w - inset, h - inset];
  side([a, b], [c, b], [0, -1]);
  side([c, b], [c, e], [1, 0]);
  side([c, e], [a, e], [0, 1]);
  side([a, e], [a, b], [-1, 0]);
  return out;
}

/** Fills the box dot by dot: `of(x, y)` gives how light it is there, and how much of the trim. */
function weave({ x, w, h, d, box }: Job, of: (px: number, py: number) => [number, number]) {
  const [iw, ih] = [Math.ceil(w * d), Math.ceil(h * d)];
  const dots = new Uint8ClampedArray(iw * ih * 4);
  const [base, trim] = [rgbOf(box.paint), rgbOf(box.trim)];
  for (let j = 0; j < ih; j++)
    for (let i = 0; i < iw; i++) {
      const [light, mix] = of(i / d, j / d);
      const k = (j * iw + i) * 4;
      for (let n = 0; n < 3; n++) dots[k + n] = (base[n] * (1 - mix) + trim[n] * mix) * light;
      dots[k + 3] = 255;
    }
  x.drawImage(sheetOf(iw, ih, dots), 0, 0, w, h);
}
/** The bikes' own chipped enamel. */
function iron({ x, w, h, d, seed }: Job, paint: string, near = wornAt) {
  const [iw, ih] = [Math.ceil(w * d), Math.ceil(h * d)];
  const from: Pt = [hash(seed, 6) * 640, hash(seed, 7) * 320];
  const dots = enamel(iw, ih, d, paint, from, (px, py) => near(px, py, w, h));
  x.drawImage(sheetOf(iw, ih, dots), 0, 0, w, h);
}
/** Low light from the upper left. */
function shine({ x, w, h }: Job, up = 0.16, down = 0.26) {
  const g = x.createLinearGradient(0, 0, w * 0.25, h);
  g.addColorStop(0, `rgba(255,206,150,${up})`);
  g.addColorStop(0.4, 'rgba(255,180,110,.02)');
  g.addColorStop(1, `rgba(28,10,4,${down})`);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
}
function rivet(x: Ink, [a, b]: Pt, r: number, paint: string) {
  x.fillStyle = 'rgba(20,8,3,.5)';
  x.beginPath();
  x.arc(a + 0.5, b + 1, r + 0.7, 0, 7);
  x.fill();
  x.fillStyle = paint;
  x.beginPath();
  x.arc(a, b, r, 0, 7);
  x.fill();
  x.fillStyle = 'rgba(255,226,180,.45)';
  x.beginPath();
  x.arc(a - r * 0.3, b - r * 0.35, r * 0.42, 0, 7);
  x.fill();
}
const inside = (px: number, py: number, w: number, h: number) => Math.min(px, w - px, py, h - py);

interface Make {
  /** The way round it. */
  edge: (j: Job) => void;
  fill: (j: Job) => void;
  /** What goes over the edge: rims, stitches, light. */
  over?: (j: Job) => void;
}

const MAKES: Record<TeamBox['stuff'], Make> = {
  /** A cutting from an old newspaper. */
  newsprint: {
    edge: ({ x, w, h, seed }) =>
      trace(
        x,
        ragged(w, h, 5, (side, i) => hash(seed + side * 91, i) * (side === 2 ? 3.4 : 1.3)),
      ),
    fill: (j) => {
      const { x, w, h, seed, box } = j;
      weave(j, (px, py) => {
        const brown = Math.max(0, 1 - inside(px, py, w, h) / 16);
        const old = noise(px * 0.03 + seed, py * 0.03);
        const grain = noise(px * 0.9, py * 0.9 + seed);
        return [0.93 + 0.08 * old + 0.05 * grain - 0.13 * brown, 0.05 * brown];
      });
      // Where it was folded.
      const at = w * (0.56 + 0.1 * hash(seed, 3));
      const g = x.createLinearGradient(at - 7, 0, at + 7, 0);
      g.addColorStop(0, 'rgba(70,40,20,0)');
      g.addColorStop(0.48, 'rgba(70,40,20,.13)');
      g.addColorStop(0.54, 'rgba(255,248,226,.4)');
      g.addColorStop(1, 'rgba(255,248,226,0)');
      x.fillStyle = g;
      x.fillRect(at - 7, 0, 14, h);
      x.fillStyle = css(box.trim, 0.85);
      x.fillRect(14, 10, w - 28, 2.6);
      x.fillRect(14, 14.6, w - 28, 0.9);
      x.fillRect(14, h - 13, w - 28, 0.9);
    },
  },
  /** The sign over a factory gate. */
  enamel: {
    edge: ({ x, w, h }) => round(x, w, h, 0, 7),
    fill: (j) => {
      iron(j, j.box.paint);
      shine(j, 0.22);
    },
    over: ({ x, w, h }) => {
      // A line pressed into the iron.
      x.strokeStyle = 'rgba(52,8,4,.6)';
      x.lineWidth = 1.6;
      round(x, w, h, 7, 3);
      x.stroke();
    },
  },
  /** A plate off a mine cart, in a copper band. */
  iron: {
    edge: ({ x, w, h }) => trace(x, cut(w, h, 0, 14)),
    fill: (j) => {
      iron(j, j.box.paint);
      shine(j);
    },
    over: ({ x, w, h, box }) => {
      x.lineWidth = 7;
      x.strokeStyle = '#2a160d';
      trace(x, cut(w, h, 4.6, 14));
      x.stroke();
      const g = x.createLinearGradient(0, 0, w * 0.3, h);
      g.addColorStop(0, '#e2a468');
      g.addColorStop(0.5, box.trim);
      g.addColorStop(1, '#6f3d1d');
      x.lineWidth = 5.4;
      x.strokeStyle = g;
      trace(x, cut(w, h, 3.8, 14));
      x.stroke();
      for (const [p] of along(w, h, 3.9, 34)) rivet(x, p, 1.9, '#a8642f');
    },
  },
  /** The back of a jacket. */
  leather: {
    edge: ({ x, w, h }) => round(x, w, h, 0, 16),
    fill: (j) => {
      const { w, h, seed } = j;
      weave(j, (px, py) => {
        const pore = noise(px * 0.42, py * 0.42 + seed);
        const worn = noise(px * 0.045 + seed, py * 0.07);
        const rub = Math.max(0, 1 - inside(px, py, w, h) / 9) * noise(px * 0.2, py * 0.2);
        return [0.8 + 0.26 * pore + 0.24 * worn, 0.22 * rub];
      });
      shine(j, 0.13);
    },
    over: ({ x, w, h, box }) => {
      // One seam in brown thread, sunk into the leather.
      x.lineWidth = 2.4;
      x.strokeStyle = 'rgba(10,4,2,.5)';
      round(x, w, h, 6.5, 11);
      x.stroke();
      x.setLineDash([5, 3.4]);
      x.lineWidth = 1.3;
      x.strokeStyle = box.trim;
      x.stroke();
      x.setLineDash([]);
    },
  },
  /** Tent cloth out of the desert, sewn by hand. */
  canvas: {
    edge: ({ x, w, h, seed }) =>
      trace(
        x,
        ragged(w, h, 3, (side, i) => 0.4 + hash(seed + side * 37, i) * 2.4),
      ),
    fill: (j) => {
      const { w, h, seed } = j;
      weave(j, (px, py) => {
        const thread = (Math.sin(px * 2.6) + Math.sin(py * 2.6)) * 0.035;
        const sun = noise(px * 0.02 + seed, py * 0.03) * 0.16;
        const dirt = Math.max(0, 1 - inside(px, py, w, h) / 18) * noise(px * 0.08, py * 0.08);
        return [0.93 + thread + sun - 0.22 * dirt, 0.1 * dirt];
      });
      shine(j, 0.1, 0.16);
    },
    over: ({ x, w, h, seed, box }) => {
      x.lineCap = 'round';
      along(w, h, 8, 12).forEach(([[a, b], [nx, ny]], i) => {
        const [long, lean] = [3.6, (hash(seed, i) - 0.5) * 1.8];
        for (const [c, o, lw] of [
          ['rgba(60,24,8,.35)', 1, 2.4],
          [box.trim, 0, 2],
        ] as const) {
          x.strokeStyle = c;
          x.lineWidth = lw;
          x.beginPath();
          x.moveTo(a - ny * long + nx * lean, b + nx * long + ny * lean + o);
          x.lineTo(a + ny * long - nx * lean, b - nx * long - ny * lean + o);
          x.stroke();
        }
      });
      x.strokeStyle = css(box.paint, 0.85);
      x.lineWidth = 0.7;
      along(w, h, 0.5, 9).forEach(([[a, b], [nx, ny]], i) => {
        if (hash(seed + 9, i) < 0.55) return;
        const long = 1.5 + hash(seed + 5, i) * 3.5;
        x.beginPath();
        x.moveTo(a, b);
        x.lineTo(a + nx * long + ny * 1.5, b + ny * long + nx * 1.5);
        x.stroke();
      });
    },
  },
  /** Dark glass in a tube of light. */
  neon: {
    edge: ({ x, w, h }) => round(x, w, h, 0, 20),
    fill: ({ x, w, h, box }) => {
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, box.paint);
      g.addColorStop(0.6, '#1c0d30');
      g.addColorStop(1, '#3a0f2c');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      const top = x.createLinearGradient(0, 0, 0, h * 0.5);
      top.addColorStop(0, 'rgba(214,150,255,.16)');
      top.addColorStop(1, 'rgba(214,150,255,0)');
      x.fillStyle = top;
      x.fillRect(0, 0, w, h * 0.5);
    },
    over: ({ x, w, h, d, box }) => {
      x.lineCap = 'round';
      const tube = (inset: number, r: number, c: string, lw: number, dash: number[], off = 0) => {
        x.setLineDash(dash);
        x.lineDashOffset = off;
        round(x, w, h, inset, r);
        x.shadowColor = c;
        x.strokeStyle = c;
        x.lineWidth = lw;
        for (const blur of [14, 5]) {
          x.shadowBlur = blur * d;
          x.stroke();
        }
        x.shadowBlur = 0;
        x.strokeStyle = 'rgba(255,244,255,.9)';
        x.lineWidth = lw * 0.36;
        x.stroke();
        x.setLineDash([]);
      };
      const way = 2 * (w + h) - 60;
      // Two tubes, violet and red, that meet with a small gap.
      tube(4, 16, box.trim, 3, [way * 0.6, way], 0);
      tube(4, 16, '#ff5a5f', 3, [way * 0.34, way], -way * 0.63);
      // His warm yellow points of light.
      x.shadowColor = '#ffb93f';
      for (let i = 0; i < 3; i++) {
        x.shadowBlur = 8 * d;
        x.fillStyle = '#ffe29a';
        x.beginPath();
        x.arc(w - 20 - i * 10, h - 13, 1.9, 0, 7);
        x.fill();
      }
      x.shadowBlur = 0;
    },
  },
  /** What the wind has left of a black flag. */
  rag: {
    edge: ({ x, w, h, seed }) =>
      trace(
        x,
        ragged(w, h, 4, (side, i) => {
          const fine = hash(seed + side * 53, i) * 2;
          const torn = Math.max(0, noise(i * 0.33 + seed, side * 7.7) - 0.52) * 22;
          return side === 0 ? fine * 0.5 : Math.min(side === 2 ? 8 : 5, fine + torn);
        }),
      ),
    fill: (j) => {
      const { x, w, h, seed, box } = j;
      weave(j, (px, py) => {
        const thread = Math.sin(px * 3.1) * Math.sin(py * 3.1) * 0.1;
        const pale = noise(px * 0.025 + seed, py * 0.05) * 0.5;
        const wave = Math.sin(px * 0.035 + seed + py * 0.012) * 0.12;
        return [0.95 + thread + pale + wave, 0.03];
      });
      // One stroke of red over the top and one under it, by a dry brush.
      for (const [y, thick] of [
        [9, 5],
        [h - 14, 2.4],
      ]) {
        for (let i = 0; i < 9; i++) {
          x.strokeStyle = css(box.trim, 0.5 + 0.4 * hash(seed, i));
          x.lineWidth = thick / 4;
          x.beginPath();
          const v = y + (i / 8 - 0.5) * thick;
          const from = 12 + hash(seed + 1, i) * 12;
          x.moveTo(from, v);
          x.quadraticCurveTo(w * 0.5, v + 1.6, w - 12 - hash(seed + 2, i) * 34, v - 0.6);
          x.stroke();
        }
      }
    },
  },
  /** A sheet of iron the rust has been eating for years, with a patch welded on. */
  scrap: {
    edge: ({ x, w, h, seed }) =>
      trace(
        x,
        ragged(w, h, 4, (side, i) => {
          const eaten = Math.max(0, noise(i * 0.42 + seed, side * 9.1) - 0.6) * 15;
          return Math.min(4.5, hash(seed + side * 71, i) * 1.1 + eaten);
        }),
      ),
    fill: (j) => {
      const { x, w, h, seed } = j;
      rust(j, seed);
      const wide = 58 + 20 * hash(seed, 4);
      for (const [pts, from] of [
        [
          [
            [w - 60, -6],
            [w + 6, -6],
            [w + 6, 18],
            [w - 47, 15],
          ],
          seed + 31,
        ],
        [
          [
            [-6, h - 15],
            [wide, h - 13],
            [wide + 15, h + 6],
            [-6, h + 6],
          ],
          seed + 57,
        ],
      ] as [Pt[], number][]) {
        x.save();
        trace(x, pts);
        x.clip();
        rust(j, from, 1.3);
        x.restore();
        weld(x, pts, seed);
      }
      shine(j, 0.12);
      for (const at of [
        [13, 13],
        [w - 13, h - 13],
      ] as Pt[])
        rivet(x, at, 3.2, '#6a3a20');
    },
  },
  /** The skin of a lizard. */
  scales: {
    edge: ({ x, w, h }) => trace(x, cut(w, h, 0, 18)),
    fill: (j) => {
      const { w, h, seed } = j;
      weave(j, (px, py) => {
        const row = Math.floor(py / 7);
        const u = ((px + (row % 2) * 6) % 12) / 12 - 0.5;
        const v = (py % 7) / 7;
        const rim = Math.hypot(u * 1.5, v - 0.1);
        const shell = rim > 0.78 ? -0.42 : 0.22 * (1 - rim);
        // Scales on the rim; smooth where the words stand.
        const k = Math.max(0, Math.min(1, 1 - (inside(px, py, w, h) - 9) / 14));
        return [0.94 + 0.1 * noise(px * 0.05 + seed, py * 0.05) + shell * k, 0.1 * k];
      });
      shine(j);
    },
    over: ({ x, w, h, box }) => {
      x.strokeStyle = css(box.trim, 0.85);
      x.lineWidth = 2;
      trace(x, cut(w, h, 1.6, 18));
      x.stroke();
    },
  },
};

const RUST = ['#2f1710', '#5f2d17', '#b5602a'].map(rgbOf);
/** Rust, layer on layer: dark where it is deep, orange where it is fresh, most of it at the edges. */
function rust({ x, w, h, d }: Job, seed: number, light = 1) {
  const [iw, ih] = [Math.ceil(w * d), Math.ceil(h * d)];
  const dots = new Uint8ClampedArray(iw * ih * 4);
  const [deep, old, fresh] = RUST;
  for (let j = 0; j < ih; j++)
    for (let i = 0; i < iw; i++) {
      const [px, py] = [i / d, j / d];
      const rim = Math.max(0, 1 - inside(px, py, w, h) / 20);
      const patch =
        noise(px * 0.035 + seed, py * 0.05) * 0.6 + noise(px * 0.16, py * 0.16 + seed) * 0.4;
      const grit = noise(px * 0.75 + seed, py * 0.75);
      // Where the words stand it stays dark and even.
      const orange =
        Math.max(0, Math.min(1, (patch - 0.62 + 0.36 * rim) * 3.2)) * (0.3 + 0.7 * rim);
      const pit = Math.max(0, Math.min(1, (0.36 - patch) * 4 + (grit < 0.2 ? 0.35 : 0)));
      const k = (j * iw + i) * 4;
      for (let n = 0; n < 3; n++) {
        const base = old[n] + (fresh[n] - old[n]) * orange;
        dots[k + n] = (base + (deep[n] - base) * pit * 0.8) * (0.84 + 0.3 * grit) * light;
      }
      dots[k + 3] = 255;
    }
  x.drawImage(sheetOf(iw, ih, dots), 0, 0, w, h);
}
/** Beads of a bad weld round a patch. */
function weld(x: Ink, pts: readonly Pt[], seed: number) {
  pts.forEach((p, s) => {
    const q = pts[(s + 1) % pts.length];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (let t = 0; t < long; t += 2.6) {
      const k = t / long;
      x.fillStyle = hash(seed + s, Math.round(t)) > 0.35 ? '#24120c' : '#6e4128';
      x.beginPath();
      x.arc(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, 1.8, 0, 7);
      x.fill();
    }
  });
}

/** A frame with its corners cut off. */
function cut(w: number, h: number, i: number, c: number): Pt[] {
  return [
    [c, i],
    [w - c, i],
    [w - i, c],
    [w - i, h - c],
    [w - c, h - i],
    [c, h - i],
    [i, h - c],
    [i, c],
  ];
}
/** One team's box, `w` by `h` px, with its shadow round it. */
export function paintBox(c: HTMLCanvasElement, w: number, h: number, box: TeamBox, seed: number) {
  const d = Math.min(2, window.devicePixelRatio || 1);
  c.width = (w + PAD * 2) * d;
  c.height = (h + PAD * 2) * d;
  const x = c.getContext('2d');
  if (!x || w < 1 || h < 1) return;
  x.scale(d, d);
  x.translate(PAD, PAD);
  const job: Job = { x, w, h, d, seed, box };
  const make = MAKES[box.stuff];
  x.save();
  x.shadowColor = 'rgba(30,12,4,.5)';
  x.shadowBlur = 10 * d;
  x.shadowOffsetY = 4 * d;
  make.edge(job);
  x.fillStyle = box.paint;
  x.fill();
  x.restore();
  x.save();
  make.edge(job);
  x.clip();
  make.fill(job);
  x.restore();
  if (box.stuff !== 'neon') {
    make.edge(job);
    const rim = x.createLinearGradient(0, 0, 0, h);
    rim.addColorStop(0, 'rgba(255,200,140,.2)');
    rim.addColorStop(0.5, 'rgba(255,180,110,.06)');
    rim.addColorStop(1, 'rgba(24,10,5,.55)');
    x.strokeStyle = rim;
    x.lineWidth = 1.1;
    x.stroke();
  }
  make.over?.(job);
}
