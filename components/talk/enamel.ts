/**
 * Iron plates in the game's own old paint (docs/specs/drive-talk.md): the wear is that of the bikes
 * (`machinePaint` in components/ride/plating.ts), drawn on a flat canvas. One solid colour, chipped to
 * dark metal along the edges and round the bolts.
 */

import { type Pt, rgbOf } from '@/lib/art/talk';

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** What the wear is read from, made once: `a` patches, `s` scratches, `b` bare metal. */
const FIELD = { w: 640, h: 320 } as const;
interface Field {
  a: Float32Array;
  s: Float32Array;
  b: Float32Array;
}
let field: Field | null = null;

function hash(x: number, y: number) {
  let k = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  k = Math.imul(k ^ (k >>> 13), 1274126177);
  return ((k ^ (k >>> 16)) >>> 0) / 4294967295;
}
function noise(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  let [u, v] = [x - i, y - j];
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const top = hash(i, j) * (1 - u) + hash(i + 1, j) * u;
  return top * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}

/** Call it while something loads: the first plate then comes without a stop. */
export function mixEnamel(): Field {
  if (field) return field;
  const { w, h } = FIELD;
  const f = {
    a: new Float32Array(w * h),
    s: new Float32Array(w * h),
    b: new Float32Array(w * h),
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      // One step is a millimetre and a half of the real thing.
      const [p, q] = [x * 0.0015, y * 0.0015];
      f.a[i] =
        noise(p * 9, q * 9 + 5) * 0.55 +
        noise(p * 31, q * 31 + 11) * 0.3 +
        noise(p * 120, q * 120) * 0.15;
      f.s[i] = noise(p * 14 + q * 60, q * 330 - p * 40) * 0.7 + noise(p * 90, q * 90 + 3) * 0.3;
      f.b[i] = noise(p * 60 + 7, q * 60);
    }
  field = f;
  return f;
}

/** Runs back at the end, so that no seam shows. */
const fold = (v: number, n: number) => {
  const k = Math.floor(v) % (2 * n);
  return k < n ? k : 2 * n - 1 - k;
};
const BARE = [62, 42, 33];
const METAL = [122, 100, 80];

/** `w` by `h` dots of old paint, `d` dots to a px, as RGBA. `near`: how close a place is to an edge, 0
 * to 1; there it chips first. */
export function enamel(
  w: number,
  h: number,
  d: number,
  paint: string,
  at: Pt,
  near: (x: number, y: number) => number,
) {
  const f = mixEnamel();
  const out = new Uint8ClampedArray(w * h * 4);
  const base = rgbOf(paint);
  const step = 1.35 / d;
  const chips = new Float32Array(w * h);
  const where = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = fold(y * step + at[1], FIELD.h) * FIELD.w;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      where[i] = row + fold(x * step + at[0], FIELD.w);
      chips[i] = clamp((f.a[where[i]] - 0.92 + 0.42 * near(x / d, y / d)) / 0.02);
    }
  }
  const lean = Math.round(d) * (w + 1);
  for (let i = 0; i < w * h; i++) {
    const k = where[i];
    const chip = chips[i];
    const coat = (0.84 + 0.22 * f.a[k]) * (1 - 0.05 * clamp((f.s[k] - 0.7) / 0.24));
    // The paint is as thick as paint: a lit lip on the far side of a chip, shade on the near one.
    const lip = ((i >= lean ? chips[i - lean] : chip) - chip) * 0.45;
    const metal = f.b[k] < 0.4 ? 0.55 : 0;
    for (let j = 0; j < 3; j++) {
      const bare = BARE[j] + (METAL[j] - BARE[j]) * metal;
      out[i * 4 + j] =
        base[j] * coat * (1 + Math.max(0, lip)) * (1 - chip) + bare * (1 + Math.min(0, lip)) * chip;
    }
    out[i * 4 + 3] = 255;
  }
  return out;
}

const sheetOf = (w: number, h: number, dots: Uint8ClampedArray) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  if (!x) return c;
  const im = x.createImageData(w, h);
  im.data.set(dots);
  x.putImageData(im, 0, 0);
  return c;
};

const CUT = 9;
const BOLT = 13;
/** Room round a plate for its shadow (px). */
export const PAD = 12;

/** How near an edge or a bolt of a plate this place is, 0 to 1. */
export function wornAt(px: number, py: number, w: number, h: number) {
  const [ex, ey] = [Math.min(px, w - px), Math.min(py, h - py)];
  const edge = Math.min(ex, ey, (ex + ey - CUT) * 0.7);
  const bolt = Math.hypot(ex - BOLT, ey - BOLT);
  return Math.max(
    clamp(1 - edge / 8),
    0.3 * clamp(1 - (edge - 6) / 10),
    0.62 * clamp(1 - (bolt - 4) / 6),
  );
}

/** One plate in somebody's paint, `w` by `h` px, with its shadow round it. */
export function paintPlate(
  c: HTMLCanvasElement,
  w: number,
  h: number,
  paint: string,
  seed: number,
) {
  const d = Math.min(2, window.devicePixelRatio || 1);
  c.width = (w + PAD * 2) * d;
  c.height = (h + PAD * 2) * d;
  const x = c.getContext('2d');
  if (!x || w < 1 || h < 1) return;
  x.scale(d, d);
  x.translate(PAD, PAD);
  const trace = () => {
    x.beginPath();
    x.moveTo(CUT, 0);
    for (const [a, b] of [
      [w - CUT, 0],
      [w, CUT],
      [w, h - CUT],
      [w - CUT, h],
      [CUT, h],
      [0, h - CUT],
      [0, CUT],
    ])
      x.lineTo(a, b);
    x.closePath();
  };
  x.save();
  x.shadowColor = 'rgba(30,12,4,.5)';
  x.shadowBlur = 10 * d;
  x.shadowOffsetY = 4 * d;
  trace();
  x.fillStyle = '#2a1710';
  x.fill();
  x.restore();

  x.save();
  trace();
  x.clip();
  const [iw, ih] = [Math.ceil(w * d), Math.ceil(h * d)];
  const from: Pt = [hash(seed, 6) * FIELD.w, hash(seed, 7) * FIELD.h];
  const dots = enamel(iw, ih, d, paint, from, (px, py) => wornAt(px, py, w, h));
  x.drawImage(sheetOf(iw, ih, dots), 0, 0, w, h);
  // Low light lies on it like on the tank of a bike.
  const g = x.createLinearGradient(0, 0, w * 0.25, h);
  g.addColorStop(0, 'rgba(255,206,150,.2)');
  g.addColorStop(0.4, 'rgba(255,180,110,.03)');
  g.addColorStop(1, 'rgba(28,10,4,.26)');
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  x.restore();

  trace();
  const rim = x.createLinearGradient(0, 0, 0, h);
  rim.addColorStop(0, 'rgba(255,214,160,.55)');
  rim.addColorStop(0.5, 'rgba(255,180,110,.1)');
  rim.addColorStop(1, 'rgba(24,10,5,.6)');
  x.strokeStyle = rim;
  x.lineWidth = 1.2;
  x.stroke();

  const [r0, g0, b0] = rgbOf(paint);
  const tone = (k: number, add: number) =>
    `rgb(${Math.round(r0 * k + add)},${Math.round(g0 * k + add * 0.8)},${Math.round(b0 * k + add * 0.55)})`;
  for (const [bx, by] of [
    [BOLT, BOLT],
    [w - BOLT, BOLT],
    [w - BOLT, h - BOLT],
    [BOLT, h - BOLT],
  ]) {
    const k = x.createRadialGradient(bx - 1.2, by - 1.4, 0.3, bx, by, 4);
    k.addColorStop(0, tone(1.2, 30));
    k.addColorStop(0.55, tone(0.85, 0));
    k.addColorStop(1, tone(0.34, 0));
    x.fillStyle = 'rgba(24,8,3,.45)';
    x.beginPath();
    x.arc(bx + 0.6, by + 1.1, 4.3, 0, 7);
    x.fill();
    x.fillStyle = k;
    x.beginPath();
    x.arc(bx, by, 3.5, 0, 7);
    x.fill();
  }
}

const dipped = new Map<string, string>();
/** A piece of the same paint, for the arrow. */
export function paintSwatch(paint: string): string {
  const had = dipped.get(paint);
  if (had) return had;
  const url = sheetOf(
    420,
    420,
    enamel(420, 420, 1, paint, [300, 40], () => 0.42),
  ).toDataURL('image/jpeg', 0.85);
  dipped.set(paint, url);
  return url;
}

let mask = '';
/** The words are worn too, but hardly: they must be read. As a CSS mask. */
export function wornWords(): string {
  if (mask) return mask;
  const n = 320;
  const dots = new Uint8ClampedArray(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const [x, y] = [i % n, Math.floor(i / n)];
    const gone = noise(x * 0.13, y * 0.13) * 0.6 + noise(x * 0.4, y * 0.4) * 0.4 > 0.8;
    dots[i * 4 + 3] = gone ? 115 : 255;
  }
  mask = `url(${sheetOf(n, n, dots).toDataURL()})`;
  return mask;
}
