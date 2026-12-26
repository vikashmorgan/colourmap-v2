/**
 * Draws Mars as a hologram on a plain 2D canvas (docs/specs/drive-mars-map.md): thin gold lines on a
 * dark disc with a glowing rim, over a cone of light from the buckle's rings. Every line comes from
 * the numbers the game itself is built with. It is drawn once, as the map opens.
 */

import { HARVEST, MINE, POOL } from '@/lib/art/deep-mine';
import { DESERT_TOWN } from '@/lib/art/desert-town';
import { ARENAS } from '@/lib/art/duel-arenas';
import { DESERT_DOOR } from '@/lib/art/jungle-land';
import { MARS_DOMES, MARS_GATES, marsCitySolids } from '@/lib/art/mars-city';
import { contour, HOLO_R, type HoloView, onHolo } from '@/lib/art/mars-holo';
import { MAGMA_FIELDS, MAGMA_RIVERS } from '@/lib/art/mars-magma';
import { BLUE_HOLE, OASIS, OASIS_DOMES, shoreRadius } from '@/lib/art/mars-oasis';
import { MARS_PLACES, type MarsPlace, type MarsSpot } from '@/lib/art/mars-places';
import { RAIL_LONG, RAIL_STOPS, railAt } from '@/lib/art/mars-rail';
import { inGap, onRing } from '@/lib/art/mars-ring';
import { floorDip } from '@/lib/art/mars-sand';
import { MARS_SHIPS, SHIP } from '@/lib/art/mars-ships';
import { SULFUR, sulfurAt } from '@/lib/art/mars-sulfur';
import { CLIFF_GAP, MARS_CLIFF, MARS_CRATER, MARS_MESAS, MESA_BRIDGES } from '@/lib/art/mars-towns';
import { MOUND_FIELD } from '@/lib/art/mound-hunt';
import { GATE_MARS } from '@/lib/art/space';
import { FALLEN_AT } from '@/lib/art/space-crystals';
import { BUTTES, COURSE } from '@/lib/art/space-rally-land';

const TURN = Math.PI * 2;
/** The light's colours, as red, green, blue. */
const GOLD = '255,214,150';
const CREAM = '255,236,205';
const REBEL = '238,112,84';
const RICH = '255,205,92';
const EMBER = '255,120,48';
const GREEN = '190,204,110';
const WATER = '126,158,72';

/** How far round you the map is lit where you have found nothing (m). */
const ROUND_YOU = 700;

type Pt = readonly [number, number, number?];
const rgba = (rgb: string, a: number) => `rgba(${rgb},${a})`;

const circle = (x: number, z: number, r: number, high = 0, n = 48): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TURN;
    return [x + Math.cos(a) * r, z + Math.sin(a) * r, high];
  });

/** A round of rock: never a true circle. */
const rock = (x: number, z: number, r: number, seed: number, high = 0, rough = 0.07): Pt[] =>
  circle(x, z, 1, high, 72).map(([px, pz], i) => {
    const a = (i / 72) * TURN;
    const q =
      r *
      (1 +
        rough * Math.sin(2 * a + seed) +
        rough * 0.7 * Math.sin(5 * a + seed * 2.3) +
        rough * 0.4 * Math.sin(11 * a + seed));
    return [x + (px - x) * q, z + (pz - z) * q, high];
  });

/** The parts of the land that take a moment to work out: once is enough. */
let land: {
  sand: [number, number, number, number][][];
  lakes: [number, number][];
  rail: Pt[];
  shore: Pt[];
  built: ReturnType<typeof marsCitySolids>;
} | null = null;
const LAKE_STEP = 20;

function landOf() {
  if (land) return land;
  const lakes: [number, number][] = [];
  for (const f of SULFUR)
    for (let x = -f.r; x <= f.r; x += LAKE_STEP)
      for (let z = -f.r; z <= f.r; z += LAKE_STEP)
        if (Math.hypot(x, z) <= f.r && sulfurAt(f, x, z).shore < 0) lakes.push([f.x + x, f.z + z]);
  const rail: Pt[] = [];
  for (let s = 0; s < RAIL_LONG; s += 80) {
    const [x, , z] = railAt(s);
    rail.push([x, z]);
  }
  const drawn = new Set(['block', 'setback', 'twist', 'tubes', 'diagrid', 'blade', 'vault']);
  for (const tag of ['pumps', 'cooler', 'desert-town', 'outcrop']) drawn.add(tag);
  land = {
    sand: contour(floorDip, HOLO_R, 100, [-8, -15, -22, -29, -36, -43]),
    lakes,
    rail,
    shore: circle(0, 0, 1, 0, 96).map((_, i) => {
      const a = (i / 96) * TURN;
      const r = shoreRadius(a);
      return [OASIS.x + Math.cos(a) * r, OASIS.z + Math.sin(a) * r];
    }),
    built: marsCitySolids(0).filter((s) => drawn.has(s.tag)),
  };
  return land;
}

/** The pen: lines, fills and glows laid on the slanted ground. */
function penOf(ctx: CanvasRenderingContext2D, v: HoloView) {
  const k = v.r / HOLO_R;
  const trace = (pts: readonly Pt[], close: boolean) => {
    ctx.beginPath();
    pts.forEach(([x, z, high = 0], i) => {
      const [px, py] = onHolo(v, x, z, high);
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    });
    if (close) ctx.closePath();
  };
  const stroke = (rgb: string, a: number, w: number) => {
    ctx.strokeStyle = rgba(rgb, a);
    ctx.lineWidth = w;
    ctx.stroke();
  };
  return {
    trace,
    line(pts: readonly Pt[], rgb: string, a: number, w = 1, close = true, glow = 0) {
      trace(pts, close);
      if (glow) {
        stroke(rgb, a * 0.22, w + glow);
        stroke(rgb, a * 0.3, w + glow * 0.4);
      }
      stroke(rgb, a, w);
    },
    fill(pts: readonly Pt[], rgb: string, a: number) {
      trace(pts, true);
      ctx.fillStyle = rgba(rgb, a);
      ctx.fill();
    },
    glow(x: number, z: number, r: number, rgb: string, a: number, flat = v.flat) {
      const [px, py, p] = onHolo(v, x, z);
      const R = r * k * p;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, rgba(rgb, a));
      g.addColorStop(0.45, rgba(rgb, a * 0.38));
      g.addColorStop(1, rgba(rgb, 0));
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, flat);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, TURN);
      ctx.fill();
      ctx.restore();
    },
    dot(x: number, z: number, r: number, rgb: string, a: number) {
      const [px, py] = onHolo(v, x, z);
      ctx.fillStyle = rgba(rgb, a);
      ctx.beginPath();
      ctx.arc(px, py, r, 0, TURN);
      ctx.fill();
    },
  };
}
type Pen = ReturnType<typeof penOf>;

/** The ribs of a glass dome. */
function dome(pen: Pen, x: number, z: number, r: number, rgb: string) {
  for (let i = 0; i < 3; i++) {
    const t = (i * Math.PI) / 3;
    const rib = Array.from({ length: 13 }, (_, j): Pt => {
      const u = (j / 12) * Math.PI;
      const q = Math.cos(u) * r;
      return [x + Math.cos(t) * q, z + Math.sin(t) * q, Math.sin(u) * r];
    });
    pen.line(rib, rgb, 0.55, 0.8, false);
  }
}

function drawSand(ctx: CanvasRenderingContext2D, v: HoloView, pen: Pen) {
  pen.glow(600, 300, 5200, '150,74,34', 0.34);
  pen.glow(3800, 600, 2600, '255,170,90', 0.16);
  pen.glow(-3000, 1900, 2100, '190,50,24', 0.2);
  landOf().sand.forEach((bits, i) => {
    ctx.beginPath();
    for (const [ax, az, bx, bz] of bits) {
      const [a, b] = [onHolo(v, ax, az), onHolo(v, bx, bz)];
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
    }
    ctx.strokeStyle = rgba('226,140,84', i % 2 ? 0.13 : 0.2);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  });
  // A dotted ring at every kilometre and a half from the middle.
  for (const r of [1500, 3000])
    for (const [x, z] of circle(0, 0, r, 0, Math.round(r / 36))) pen.dot(x, z, 0.8, GOLD, 0.34);
}

function drawFire(ctx: CanvasRenderingContext2D, v: HoloView, pen: Pen) {
  const w = (LAKE_STEP * v.r) / HOLO_R;
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath();
  for (const [x, z] of landOf().lakes) {
    const [px, py] = onHolo(v, x, z);
    ctx.moveTo(px + w, py);
    ctx.ellipse(px, py, w, w * v.flat, 0, 0, TURN);
  }
  ctx.fillStyle = rgba(WATER, 0.8);
  ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  for (const f of SULFUR) pen.glow(f.x, f.z, f.r * 1.25, GREEN, 0.2);
  for (const m of MAGMA_FIELDS) {
    pen.glow(m.x, m.z, m.r * 1.15, EMBER, 0.5);
    for (const u of [0.93, 0.67, 0.39])
      pen.line(rock(m.x, m.z, m.r * u, m.seed, 0, 0.09), EMBER, 0.5);
  }
  for (const river of MAGMA_RIVERS) pen.line(river.pts, EMBER, 0.8, 1.3, false, 5);
}

function drawRace(ctx: CanvasRenderingContext2D, pen: Pen) {
  const track = COURSE.filter((_, i) => i % 5 === 0).map(([x, z]): Pt => [x, z]);
  pen.line(track, CREAM, 0.75, 1.6, true, 6);
  ctx.setLineDash([2, 7]);
  pen.line(track, '255,160,90', 0.8, 3);
  ctx.setLineDash([]);
  for (const b of BUTTES) {
    pen.line(rock(b.x, b.z, b.r, b.x), '232,160,104', 0.4, 0.8);
    pen.line(rock(b.x, b.z, b.r * 0.6, b.x, 120), '232,160,104', 0.45, 0.8);
  }
}

/** The capsule wall with its canyon, and the tabletops with their bridges: rebel ground. */
function drawRebels(pen: Pen) {
  const c = MARS_CLIFF;
  pen.glow(c.x - c.deep / 2, -1400, 900, REBEL, 0.22);
  pen.glow(1850, -2100, 900, REBEL, 0.24);
  const parts = [
    [c.z0, CLIFF_GAP.z - CLIFF_GAP.half],
    [CLIFF_GAP.z + CLIFF_GAP.half, c.z1],
  ];
  for (const [a, b] of parts)
    for (let l = 0; l < 4; l++) {
      const [high, inset] = [(c.high * l) / 3, l * 24];
      const edge = (x: number, z: number): Pt => [x + Math.sin(z * 0.013 + l) * 16, z, high];
      const pts: Pt[] = [];
      for (let z = a + inset; z <= b - inset; z += 30) pts.push(edge(c.x - inset, z));
      for (let z = b - inset; z >= a + inset; z -= 30) pts.push(edge(c.x - c.deep + inset, z));
      if (!l) pen.fill(pts, REBEL, 0.17);
      const top = l === 3;
      pen.line(pts, REBEL, top ? 0.95 : 0.5, top ? 1.4 : 0.8, true, top ? 4 : 0);
    }
  for (const m of MARS_MESAS)
    for (let l = 0; l < 5; l++) {
      const top = l === 4;
      const pts = rock(m.x, m.z, m.r * (1.5 - 0.125 * l), m.x + m.z, (m.h * l) / 4, 0.05);
      if (top) pen.fill(pts, REBEL, 0.22);
      pen.line(pts, REBEL, top ? 1 : 0.42, top ? 1.4 : 0.8, true, top ? 4 : 0);
    }
  for (const [a, b] of MESA_BRIDGES) {
    const ends = [MARS_MESAS[a], MARS_MESAS[b]].map((m): Pt => [m.x, m.z, m.h]);
    pen.line(ends, REBEL, 0.8, 1, false);
  }
}

function drawCrater(pen: Pen) {
  const c = MARS_CRATER;
  for (const [r, high] of [
    [c.rim, 0],
    [c.rim + 65, c.high],
    [c.rim + c.thick, 0],
  ])
    pen.line(
      circle(c.x, c.z, r, high, 72),
      GOLD,
      high ? 0.9 : 0.5,
      high ? 1.4 : 0.9,
      true,
      high ? 5 : 0,
    );
}

function drawMine(pen: Pen) {
  for (let i = 0; i < 8; i++) {
    const u = i / 7;
    const ring = circle(MINE.x, MINE.z, MINE.r - (MINE.r - POOL.r) * u, -MINE.deep * u * 0.6);
    pen.line(ring, '255,122,84', 0.35 + 0.4 * u, 1 + 0.4 * u);
  }
  pen.fill(circle(MINE.x, MINE.z, POOL.r, -MINE.deep * 0.6), '255,72,34', 0.3);
  pen.glow(MINE.x, MINE.z, 760, '255,80,36', 0.42);
  for (let i = 0; i < 9; i++) {
    const step = rock(
      HARVEST.x,
      HARVEST.z,
      HARVEST.r * (1 - i * 0.095),
      4.2,
      HARVEST.high * (i / 8),
    );
    pen.line(step, '255,112,76', 0.3 + 0.05 * i);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.3;
    const tip: Pt = [FALLEN_AT.x + Math.cos(a) * 110, FALLEN_AT.z + Math.sin(a) * 110];
    pen.line([[FALLEN_AT.x, FALLEN_AT.z], tip], '255,190,90', 0.9, 1.2, false);
  }
  pen.glow(FALLEN_AT.x, FALLEN_AT.z, 260, '255,180,80', 0.6);
}

function drawOasis(ctx: CanvasRenderingContext2D, pen: Pen) {
  const hole = [OASIS.x + BLUE_HOLE.x, OASIS.z + BLUE_HOLE.z] as const;
  pen.glow(OASIS.x, OASIS.z, 900, RICH, 0.4);
  ctx.globalCompositeOperation = 'source-over';
  pen.fill(landOf().shore, '62,150,152', 0.95);
  pen.fill(circle(...hole, BLUE_HOLE.r + 55), '34,104,130', 1);
  pen.fill(circle(...hole, BLUE_HOLE.r), '12,44,76', 1);
  ctx.globalCompositeOperation = 'lighter';
  pen.line(landOf().shore, '190,236,214', 0.9, 1.3, true, 5);
  for (const d of OASIS_DOMES) {
    const [x, z] = [OASIS.x + d.x, OASIS.z + d.z];
    pen.fill(circle(x, z, d.r, 0, 24), RICH, 0.5);
    pen.line(circle(x, z, d.r, 0, 24), RICH, 1, 1, true, 3);
    dome(pen, x, z, d.r, RICH);
  }
}

/** Every building, as its own small outline; the tall ones stand up. */
function drawCities(pen: Pen) {
  for (const d of MARS_DOMES) {
    pen.fill(circle(d.x, d.z, d.r), GOLD, 0.2);
    pen.line(circle(d.x, d.z, d.r), GOLD, 0.95, 1.3, true, 5);
    dome(pen, d.x, d.z, d.r, GOLD);
  }
  for (const s of landOf().built) {
    let foot: Pt[];
    let high = 0;
    if (s.kind === 'box') {
      const [a, b] = [s.min, s.max];
      high = b[1];
      foot = [
        [a[0], a[2]],
        [b[0], a[2]],
        [b[0], b[2]],
        [a[0], b[2]],
      ];
      if (high > 150) {
        for (const [x, z] of foot)
          pen.line(
            [
              [x, z],
              [x, z, high],
            ],
            GOLD,
            0.38,
            0.7,
            false,
          );
        const roof = foot.map(([x, z]): Pt => [x, z, high]);
        pen.line(roof, GOLD, 0.8, 0.8);
      }
    } else if (s.kind === 'column') foot = circle(s.x, s.z, s.r, 0, 14);
    else foot = circle(s.pos[0], s.pos[2], s.r, 0, 14);
    pen.fill(foot, GOLD, high > 400 ? 0.5 : 0.2);
    pen.line(foot, GOLD, 0.6, 0.7);
  }
  pen.line(circle(DESERT_TOWN.x, DESERT_TOWN.z, DESERT_TOWN.r), CREAM, 0.75, 1.1, true, 3);
}

function drawRail(ctx: CanvasRenderingContext2D, v: HoloView, pen: Pen) {
  const { rail } = landOf();
  pen.line(rail, GOLD, 0.34, 3);
  ctx.setLineDash([1.2, 5]);
  pen.line(rail, CREAM, 0.95, 1.5);
  ctx.setLineDash([]);
  ctx.globalCompositeOperation = 'source-over';
  for (const s of RAIL_STOPS) {
    const [x, , z] = railAt(s.s);
    const [px, py] = onHolo(v, x, z);
    ctx.beginPath();
    ctx.arc(px, py, 3.4, 0, TURN);
    ctx.fillStyle = 'rgb(30,16,10)';
    ctx.fill();
    ctx.strokeStyle = rgba(CREAM, 1);
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
}

/** The landed ships, the stone gates, the mounds, the sword arenas and the two doors. */
function drawMarks(ctx: CanvasRenderingContext2D, v: HoloView, pen: Pen) {
  for (const s of MARS_SHIPS) {
    const [sin, cos] = [Math.sin(s.yaw), Math.cos(s.yaw)];
    const [long, wide] = [(SHIP.long / 2) * s.scale, (SHIP.wide / 2) * s.scale];
    const hull = [
      [1, 0],
      [0.2, 1],
      [-1, 0.7],
      [-0.8, 0],
      [-1, -0.7],
      [0.2, -1],
    ].map(([a, b]): Pt => {
      const [u, w] = [a * long, b * wide];
      return [s.x + sin * u + cos * w, s.z + cos * u - sin * w];
    });
    pen.fill(hull, CREAM, 0.2);
    pen.line(hull, CREAM, 0.8);
  }
  for (const g of MARS_GATES) {
    const half = Math.cos(g.yaw) * 75;
    pen.line(
      [
        [g.x - half, g.z],
        [g.x + half, g.z],
      ],
      GOLD,
      0.9,
      2.4,
      false,
    );
  }
  for (let i = 0; i < 13; i++) {
    const [a, r] = [i * 2.4, 48 * Math.sqrt(i)];
    const at = [MOUND_FIELD.x + Math.cos(a) * r, MOUND_FIELD.z + Math.sin(a) * r] as const;
    pen.line(circle(...at, 26, 0, 12), GOLD, 0.75);
  }
  for (const a of Object.values(ARENAS)) {
    if (a.world !== 'mars') continue;
    const [px, py] = onHolo(v, a.at[0], a.at[2]);
    ctx.beginPath();
    ctx.moveTo(px - 5, py - 5);
    ctx.lineTo(px + 5, py + 5);
    ctx.moveTo(px + 5, py - 5);
    ctx.lineTo(px - 5, py + 5);
    ctx.strokeStyle = rgba(CREAM, 1);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  for (const [x, z] of [
    [GATE_MARS.pos[0], GATE_MARS.pos[2]],
    [DESERT_DOOR.x, DESERT_DOOR.z],
  ]) {
    const [px, py] = onHolo(v, x, z);
    for (const r of [3.5, 7]) {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, TURN);
      ctx.strokeStyle = rgba(CREAM, r > 5 ? 0.6 : 1);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
}

/** The broken ring, standing up out of the sand. */
function drawRing(pen: Pen) {
  let run: Pt[] = [];
  const end = () => {
    if (run.length > 1) pen.line(run, '232,154,98', 0.9, 1.8, false, 5);
    run = [];
  };
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * TURN;
    const [x, y, z] = onRing(a);
    if (y < 0 || inGap(a)) end();
    else run.push([x, z, y]);
  }
  end();
}

/** What is lit: every place you have found, end to end, and the sand round you. */
export function litSpots(
  found: readonly MarsPlace[],
  you: MarsSpot | null,
): [number, number, number][] {
  const out: [number, number, number][] = found.flatMap((p) =>
    p.end
      ? [0, 0.5, 1].map((u): [number, number, number] => [
          p.x + ((p.end?.[0] ?? p.x) - p.x) * u,
          p.z + ((p.end?.[1] ?? p.z) - p.z) * u,
          p.lit,
        ])
      : [[p.x, p.z, p.lit] as [number, number, number]],
  );
  if (you) out.push([you.x, you.z, ROUND_YOU]);
  return out;
}

/** Lays the dark over everything you have not found, with soft edges. */
function drawDark(
  ctx: CanvasRenderingContext2D,
  v: HoloView,
  lit: readonly [number, number, number][],
) {
  const dark = document.createElement('canvas');
  dark.width = ctx.canvas.width;
  dark.height = ctx.canvas.height;
  const d = dark.getContext('2d');
  if (!d) return;
  d.scale(dark.width / v.w, dark.height / v.h);
  d.fillStyle = 'rgba(19,10,6,0.97)';
  d.fillRect(0, 0, v.w, v.h);
  d.globalCompositeOperation = 'destination-out';
  for (const [x, z, r] of lit) {
    const [px, py, p] = onHolo(v, x, z);
    const R = (r * v.r * p) / HOLO_R;
    const g = d.createRadialGradient(0, 0, R * 0.6, 0, 0, R);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    d.save();
    d.translate(px, py);
    d.scale(1, v.flat);
    d.fillStyle = g;
    d.beginPath();
    d.arc(0, 0, R, 0, TURN);
    d.fill();
    d.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(dark, 0, 0, v.w, v.h);
}

/** The buckle's rings, and the cone of light that stands on them. */
function drawBeam(ctx: CanvasRenderingContext2D, v: HoloView) {
  const { cx, cy, r, flat, base } = v;
  const low = cy + r * flat * 0.35;
  const wide = r * 0.96;
  ctx.globalCompositeOperation = 'lighter';
  const cone = ctx.createLinearGradient(0, base, 0, cy);
  cone.addColorStop(0, 'rgba(255,176,90,0.5)');
  cone.addColorStop(0.5, 'rgba(255,150,70,0.12)');
  cone.addColorStop(1, 'rgba(255,150,70,0.04)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(cx - 32, base);
  ctx.lineTo(cx - wide, low);
  const belly = cy + r * flat * 1.25;
  ctx.bezierCurveTo(cx - wide * 0.8, belly, cx + wide * 0.8, belly, cx + wide, low);
  ctx.lineTo(cx + 32, base);
  ctx.fill();
  for (let i = 1; i < 6; i++) {
    ctx.strokeStyle = `rgba(255,${190 + i * 8},${120 + i * 14},${1 - i * 0.13})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx, base, i * 8, i * 2.7, 0, 0, TURN);
    ctx.stroke();
  }
}

function drawRim(ctx: CanvasRenderingContext2D, pen: Pen) {
  ctx.globalCompositeOperation = 'lighter';
  pen.line(circle(0, 0, HOLO_R, 0, 160), '255,190,110', 0.95, 2.2, true, 16);
  pen.line(circle(0, 0, HOLO_R, 0, 160), '255,244,220', 0.95, 1.4);
  pen.line(circle(0, 0, HOLO_R * 1.035, 0, 160), GOLD, 0.3);
  circle(0, 0, HOLO_R * 1.06, 0, 144).forEach(([x, z], i) => {
    pen.dot(x, z, i % 12 ? 0.8 : 1.8, GOLD, 0.6);
  });
}

/** Draws the whole hologram, sized in CSS pixels by its view. */
export function drawMarsHolo(
  ctx: CanvasRenderingContext2D,
  v: HoloView,
  found: readonly MarsPlace[],
  you: MarsSpot | null,
) {
  const pen = penOf(ctx, v);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawBeam(ctx, v);
  ctx.globalCompositeOperation = 'source-over';
  pen.fill(circle(0, 0, HOLO_R, 0, 160), '38,20,12', 0.72);
  ctx.save();
  // The ground stays inside its rim, but what stands up may rise over it.
  pen.trace(circle(0, 0, HOLO_R, 0, 160), true);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  drawSand(ctx, v, pen);
  drawFire(ctx, v, pen);
  drawRace(ctx, pen);
  drawRebels(pen);
  drawCrater(pen);
  drawMine(pen);
  drawOasis(ctx, pen);
  drawCities(pen);
  drawRail(ctx, v, pen);
  drawMarks(ctx, v, pen);
  // Once you have been everywhere, the whole of Mars is lit.
  if (found.length < MARS_PLACES.length) drawDark(ctx, v, litSpots(found, you));
  ctx.restore();
  ctx.globalCompositeOperation = 'lighter';
  if (found.some((p) => p.id === 'ring')) drawRing(pen);
  drawRim(ctx, pen);
  ctx.restore();
}
