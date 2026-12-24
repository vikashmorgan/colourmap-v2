/**
 * The harvest terraces on Mars (lib/art/deep-mine.ts): a hill stepped like rice fields, each step a
 * chain of shallow pools. The liquid comes up at the crown, thickens and brightens from pool to pool
 * as the sun dries it, and is drawn off at the foot into glass. Water wheels turn on the steps and
 * long arms sweep the widest pools. Part of the hill is left as plain sand.
 */

import * as THREE from 'three';
import {
  CROWN,
  chanceAt,
  edges,
  HARVEST,
  levelOf,
  MINE,
  poolAt,
  soft,
  tilled,
} from '@/lib/art/deep-mine';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { copperSkin, Forge, halos } from './copper';
import {
  type DeepMineView,
  dress,
  Glass,
  type Mover,
  moving,
  Sheet,
  TAU,
  V,
  type V3,
  wheel,
} from './deep-mine';
import { inPit, mineGround } from './deep-mine-skin';
import { antennaMast, bandDome, porthole, portholeDome, walkway } from './flat-domes';
import { AIR } from './mars-air';

const SUN = V(...MARS_LIGHT);
const COLS = 1321;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const LAST = HARVEST.levels;
/** How high a pool's mud wall stands over the liquid, and how wide it is (m). */
const LIP = 1.7;
const WIDE = 3;

const angle = (i: number) => (i / (COLS - 1)) * TAU;

/** How wide step k is at an angle, and the middle of it. */
export function stepAt(a: number, k: number): { p: V3; wide: number } {
  const e = edges(a);
  const r = (e[k - 1] + e[k]) / 2;
  return { p: [Math.cos(a) * r, levelOf(k), Math.sin(a) * r], wide: e[k] - e[k - 1] };
}

/** The step at an angle, among `from`..`to`, that is widest. */
function widest(a: number, from: number, to: number): number {
  let best = from;
  for (let k = from; k <= to; k++) if (stepAt(a, k).wide > stepAt(a, best).wide) best = k;
  return best;
}

function hill(): THREE.Mesh {
  const s = new Sheet(COLS);
  const rim = Array.from({ length: COLS }, (_, i) => edges(angle(i)));
  const till = Array.from({ length: COLS }, (_, i) => tilled(angle(i)));
  /** One row: `r` out, `y` high when tilled; elsewhere the hill is a smooth dune through both. */
  const row = (
    of: (i: number) => { r: number; y: number; wet?: number; rich?: number; ao?: number },
  ) =>
    s.row((i) => {
      const a = angle(i);
      const { r, y, wet = 0, rich = 0, ao = 1 } = of(i);
      const e = rim[i];
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      const u = Math.min(1, Math.max(0, (r - CROWN) / (e[LAST] - CROWN)));
      const t = till[i];
      const dune =
        HARVEST.high * (1 - u) ** 1.25 * (1 + 0.1 * u) +
        9 * u * (1 - u) * (soft(x * 0.012, z * 0.012) - 0.5) * 4;
      return {
        p: [x, mix(Math.min(dune, HARVEST.high), y, t), z],
        a: [0.6, 1 - t, wet * (t > 0.97 ? 1 : 0), mix(1, ao, t)],
        b: [rich, -20 - 0.95 * (HARVEST.high - y), 0],
      };
    });
  row(() => ({ r: 0.1, y: HARVEST.high }));
  row(() => ({ r: CROWN, y: HARVEST.high }));
  for (let k = 1; k <= LAST; k++) {
    const y = levelOf(k);
    // Thin and dark where it comes up, thick and bright at the foot; every pool a little different.
    const pools = rim.map((e, i) => {
      const [r0, r1] = [e[k - 1], e[k]];
      const { id, wall } = poolAt(angle(i), k, (r0 + r1) / 2);
      const luck = chanceAt(id, k, 7);
      return {
        wall,
        r0,
        r1,
        wide: r1 - r0,
        dry: luck > 0.9,
        rich: 0.12 + 0.72 * (k / LAST) ** 1.2 + 0.34 * (chanceAt(id, k, 9) - 0.5),
      };
    });
    const pt = (
      f: (q: (typeof pools)[number]) => { r: number; up: number; wet: number; ao: number },
    ) =>
      row((i) => {
        const q = pools[i];
        const v = f(q);
        // Mud walls between one pool and the next.
        const bar = Math.max(0, 1 - q.wall / WIDE);
        const up = Math.max(v.up, bar * LIP);
        const shore = Math.min(1, Math.max(0, (q.wall - WIDE) / 3));
        return {
          r: v.r,
          y: y + up,
          wet: q.dry ? v.wet * 0.35 * shore : v.wet * shore,
          rich: q.rich,
          ao: v.ao,
        };
      });
    const lip = (q: { wide: number }) => Math.min(WIDE, q.wide * 0.3);
    pt((q) => ({ r: q.r0 + 1.6, up: 0.9, wet: 0, ao: 0.5 }));
    pt((q) => ({ r: q.r0 + 2.4, up: 0, wet: 0.2, ao: 0.6 }));
    pt((q) => ({ r: q.r0 + 4, up: 0, wet: 1, ao: 0.8 }));
    pt((q) => ({ r: mix(q.r0 + 4, q.r1 - lip(q) - 1.6, 0.5), up: 0, wet: 1, ao: 1 }));
    pt((q) => ({ r: Math.max(q.r1 - lip(q) - 1.6, q.r0 + 4.2), up: 0, wet: 1, ao: 1 }));
    pt((q) => ({ r: Math.max(q.r1 - lip(q), q.r0 + 4.4), up: 0.3, wet: 0.1, ao: 0.9 }));
    pt((q) => ({ r: Math.max(q.r1 - lip(q) * 0.75, q.r0 + 4.6), up: LIP, wet: 0, ao: 1 }));
    pt((q) => ({ r: q.r1 - 0.2, up: LIP * 0.9, wet: 0, ao: 1 }));
  }
  // The last wall, then the foot running out into the desert.
  row((i) => ({ r: rim[i][LAST] + 2, y: 1.5, ao: 0.6 }));
  row((i) => ({ r: rim[i][LAST] + 30, y: 1.2 }));
  row((i) => ({ r: rim[i][LAST] + 60, y: -2 }));
  return s.mesh(mineGround(), true);
}

/** A low sweeping arm on a post, with a comb that skims the pool. */
function sweeper(f: Forge, l: number) {
  f.truss(V(0, 6, 0), V(l, 5, 0), 2.6, 0.45, 'burnt');
  f.box([l * 0.9, 1.8, 0.5], [l * 0.52, 0.5, 0], 'sand', { plate: 5 });
  for (let i = 1; i < 6; i++) f.bar(V((l * i) / 6, 5, 0), V((l * i) / 6, 1.5, 0), 0.4, 'iron');
  f.truss(V(0, 6, 0), V(-l * 0.3, 6, 0), 2.6, 0.45, 'burnt');
  f.box([5, 4, 4], [-l * 0.3, 4, 0], 'copper');
  f.lamp(l, 7, 0, 20, 0.7, 7);
}

export function harvestTerraces(): DeepMineView {
  const group = new THREE.Group();
  const movers: Mover[] = [];
  const metal = inPit(copperSkin());
  const f = new Forge();
  const glass = new Glass();
  group.add(hill());

  // The crown: tanks of what has come up from the mine, round a still house.
  f.at(0, HARVEST.high - 1, 0, 0, () => {
    portholeDome(f, 34, 14);
    f.at(-46, 0, -20, 0, () => antennaMast(f, 58, 12));
  });
  for (let i = 0; i < 5; i++) {
    const a = -0.75 + i * 0.58;
    glass.tank(
      f,
      [Math.cos(a) * 52, HARVEST.high - 1, Math.sin(a) * 52],
      8.5,
      40 + 12 * (i % 2),
      i + 11,
    );
  }

  // Water wheels on the steps, each standing in one pool and pouring into the next.
  for (const [i, [a, from, to, r]] of (
    [
      [1.02, 5, 8, 21],
      [-0.35, 7, 11, 24],
      [0.5, 10, 14, 25],
      [1.5, 8, 12, 20],
      [0.05, 13, 16, 27],
      [1.05, 14, 17, 25],
      [-0.72, 11, 15, 20],
    ] as const
  ).entries()) {
    const k = widest(a, from, to);
    const e = edges(a)[k];
    const y = levelOf(k) + r * 0.82;
    const at: V3 = [Math.cos(a) * (e + 1), y - 4, Math.sin(a) * (e + 1)];
    const face = -a;
    f.at(at[0], at[1], at[2], face, () => {
      for (const s of [-1, 1]) {
        f.bar(V(-r * 0.55, -r * 1.05, s * 6.4), V(0, 0, s * 5), 1.5, 'burnt');
        f.bar(V(r * 0.55, -r * 1.6, s * 6.4), V(0, 0, s * 5), 1.5, 'burnt');
      }
      f.lamp(0, 0, 9, 34, 1, 12);
    });
    const w = moving(group, (q) => wheel(q, r, 14, 6, 8), at, face, metal, dress);
    movers.push((t) => {
      w.rotation.z = -t * 0.34 - i;
    });
  }

  // Long arms turning slowly over the widest pools.
  for (const [i, a] of [0.27, 0.78, 1.28, -0.2, -0.55, 0.6].entries()) {
    const k = widest(a, 9 + (i % 3) * 2, LAST - 1);
    const { p, wide } = stepAt(a, k);
    if (wide < 16) continue;
    f.at(p[0], p[1], p[2], 0, () => {
      f.shaft([2.4, 1.6, 7], [0, -1, 0], 'burnt', { seg: 12 });
    });
    const arm = moving(group, (q) => sweeper(q, wide * 0.4), p, 0, metal, dress);
    movers.push((t) => {
      arm.rotation.y = t * 0.22 + i * 1.9;
    });
  }

  // Huts on the mud walls, half sunk, and paths of lamps down the steps.
  for (let i = 0; i < 12; i++) {
    const a = -0.95 + i * 0.235 + 0.06 * chanceAt(i, 21);
    const k = 3 + Math.floor(chanceAt(i, 22) * (LAST - 6));
    const e = edges(a);
    f.at(Math.cos(a) * (e[k - 1] + 2), levelOf(k) - 1, Math.sin(a) * (e[k - 1] + 2), -a, () =>
      i % 3 ? portholeDome(f, 7 + 3 * chanceAt(i, 23), 8) : bandDome(f, 9),
    );
  }
  for (const a of [0.9, -0.08])
    for (let k = 1; k <= LAST; k++) {
      const r = edges(a)[k] - 1;
      f.at(Math.cos(a) * r, levelOf(k) + LIP, Math.sin(a) * r, 0, () => {
        f.shaft([0.5, 0.3, 5], [0, 0, 0], 'iron', { seg: 6 });
        f.lamp(0, 5.4, 0, 16, 0.9, 8);
      });
    }

  // At the foot the ripe liquid is drawn into glass, round the hill and away to the mine.
  const foot = (a: number, d: number, y: number): V3 => {
    const r = edges(a)[LAST] + d;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };
  const round: V3[] = Array.from({ length: 15 }, (_, i) => foot(-0.95 + i * 0.165, 22, 13));
  const to: V3 = [
    MINE.x - HARVEST.x + Math.cos(-HALF_) * 640,
    26,
    MINE.z - HARVEST.z + Math.sin(-HALF_) * 640,
  ];
  const last = round[round.length - 1];
  const run: V3[] = [...round, [mix(last[0], to[0], 0.4), 20, mix(last[2], to[2], 0.4)], to];
  glass.tube(f, run, 6, 46);
  glass.tube(
    f,
    run.map(([x, y, z]) => [x * 1.0 + 15, y - 2, z + 6] as V3),
    3.6,
    40,
    70,
  );
  for (const [i, p] of run.entries())
    if (i % 2 === 0)
      f.at(p[0], 0, p[2], 0, () => {
        for (const s of [-1, 1]) f.bar(V(s * 9, -2, 0), V(s * 4, p[1] - 4, 0), 1.8, 'burnt');
        f.box([24, 2, 5], [4, p[1] - 8, 0], 'sand');
      });
  // The draw houses: a tank and a dome at each low corner.
  for (const [i, a] of [-0.6, 0.12, 0.72, 1.22].entries()) {
    const p = foot(a, 62, 0);
    glass.tank(f, p, 13, 48 + 10 * (i % 2), i + 21);
    const d = foot(a + 0.1, 74, 0);
    f.at(d[0], 0, d[2], -a, () => (i % 2 ? bandDome(f, 24) : portholeDome(f, 22, 12)));
    glass.tube(
      f,
      [foot(a, -4, 14), foot(a, 14, 22), foot(a, 38, 40), [p[0], 64 + 10 * (i % 2), p[2]]],
      2.6,
      20,
    );
  }
  walkway(
    f,
    [foot(-0.5, 78, 0), foot(-0.2, 96, 0), foot(0.22, 78, 0)].map((p): [number, number] => [
      p[0],
      p[2],
    ]),
    5,
  );
  f.at(...foot(0.42, 120, 0), -0.42, () => {
    f.box([30, 16, 40], [0, 0, 0], 'burnt', { taper: 0.9 });
    for (const z of [-12, 0, 12]) f.at(14.4, 8, z, 0, () => porthole(f, 3.6));
  });

  const built = f.finish(SUN, [], f.spills, metal);
  built.traverse((o) => {
    if (o instanceof THREE.Mesh) dress(o.material as THREE.Material);
  });
  group.add(built, halos(f.spills, AIR.uAirT));
  glass.into(group);
  group.position.set(HARVEST.x, 0, HARVEST.z);
  group.userData.harvest = LAST;
  return {
    group,
    update(t) {
      for (const m of movers) m(t);
    },
  };
}
const HALF_ = Math.PI / 2;
