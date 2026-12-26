/**
 * The old mine, as you see it (docs/specs/drive-space.md, "The old mine"). `mineInside` is the place
 * behind the mouth, `mineYard` what stands before it on the haul road of the Deep Mine. They meet at
 * the mouth, 0,0,0. The plan is lib/art/old-mine.ts.
 */

import * as THREE from 'three';
import { chanceAt, mineAt, soft } from '@/lib/art/deep-mine';
import {
  alongPit,
  bent,
  beside,
  cartAt,
  DRIFTS,
  floorAt,
  GAUGE,
  inGallery,
  LAMPS,
  LONG,
  MOUTH,
  MOUTH_AT,
  OPENING,
  PARKED,
  PROPS,
  rockAt,
  roomAt,
  TRACKS,
  type V3,
  wayTo,
  YARD,
} from '@/lib/art/old-mine';
import { FALLEN } from '@/lib/art/old-mine-walk';
import { inPit } from './deep-mine-skin';
import { type CartView, mineCart, RAIL_HIGH, railAlong } from './mine-cart';
import { Pile, TAU, V } from './old-mine-parts';
import { inside, iron, MINE_AIR, motes, NEAREST, stone, timber, withRun } from './old-mine-skin';

const at = (p: V3) => V(...p);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** From 0 at `a` to 1 at `b`, whichever of them is the greater. */
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** The lamps' own colour: a weak, warm bulb. */
export const BULB = new THREE.Color(1, 0.56, 0.24);

interface Piles {
  stone: Pile;
  timber: Pile;
  iron: Pile;
}
const piles = (): Piles => ({ stone: new Pile(), timber: new Pile(), iron: new Pile() });
const skins = (light: <M extends THREE.Material>(m: M) => M) => {
  const all = { stone: light(stone()), timber: light(withRun(timber())), iron: light(iron()) };
  // Tubs and sheets of iron are seen from both sides.
  all.iron.side = THREE.DoubleSide;
  return all;
};

/** Sleepers and two rails along a line. `where`: a spot of floor, and which way the line runs. */
function track(p: Piles, length: number, where: (d: number, across: number) => V3, seed: number) {
  const n = Math.round(length / 0.62);
  for (let i = 0; i <= n; i++) {
    const d = Math.min(length, (i / n) * length + 0.16 * (chanceAt(i, seed) - 0.5));
    if (chanceAt(i, seed + 2) > 0.93) continue;
    const [l, r] = [0.56 + 0.13 * chanceAt(i, seed + 3), 0.56 + 0.13 * chanceAt(i, seed + 4)];
    const skew = 0.09 * (chanceAt(i, seed + 5) - 0.5);
    const [a, b] = [at(where(d + skew, -l)), at(where(d - skew, r))];
    a.y -= 0.028 + 0.03 * chanceAt(i, seed + 6);
    b.y -= 0.028 + 0.03 * chanceAt(i, seed + 7);
    p.timber.bar(a, b, 0.15 + 0.05 * chanceAt(i, seed + 8), 0.11, {
      k: [chanceAt(i, seed + 9) * 0.7, 0.25, 0, 0],
      warp: 0.02,
    });
    for (const s of [-1, 1]) {
      const [e] = bent(d, s);
      const q = at(where(d, s * (GAUGE / 2) + e));
      for (const o of [-1, 1])
        p.iron.bar(
          q.clone().add(V(o * 0.045, 0.018, 0)),
          q.clone().add(V(o * 0.045, 0.05, 0)),
          0.02,
          0.03,
          {
            up: V(0, 0, 1),
            k: [0.2, 0.2, 0, 0],
          },
        );
    }
  }
  for (const s of [-1, 1]) {
    const steps = Math.round(length / 0.3);
    railAlong(
      p.iron,
      Array.from({ length: steps + 1 }, (_, i) => {
        const d = (i / steps) * length;
        const [e, y] = bent(d, s);
        const q = at(where(d, s * (GAUGE / 2) + e));
        q.y += 0.03 + y;
        return q;
      }),
    );
  }
}
/** Rails lie on their own bed, evener than the floor round them. */
const BED = 0.0;

/** Half the opening's outline: from the right foot, up the jamb and over to the crown. */
const archAt = (t: number, grow = 0): [number, number] => {
  // 0..0.42 the straight jamb, then the round.
  const [w, spring] = [OPENING.wide / 2, 1.35];
  if (t < 0.42) return [w + grow, (t / 0.42) * spring];
  const a = ((t - 0.42) / 0.58) * (Math.PI / 2);
  return [Math.cos(a) * (w + grow), spring + Math.sin(a) * (OPENING.high - spring + grow)];
};

/** The stones round an opening, laid dry: `z` how far out its face stands, `way` 1 facing +z. */
function arch(p: Pile, base: V3, way: number, open: number, seed = 1) {
  const n = 11;
  const [bx, by, bz] = base;
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const t1 = (i + 1) / n + 0.002;
      const c = (k: number) => chanceAt(i + (s > 0 ? 40 : 0), seed, k);
      const thick = i < 5 ? 0.42 + 0.22 * c(1) : 0.42 + 0.08 * c(1);
      const face = 0.24 + 0.1 * c(2);
      const deep = 0.75;
      const g = new THREE.BoxGeometry(1, 1, 1, 5, 4, 5);
      const q = g.attributes.position;
      for (let v = 0; v < q.count; v++) {
        const [u, r, d] = [q.getX(v) + 0.5, q.getY(v) + 0.5, q.getZ(v) + 0.5];
        // Corners knocked round, faces dressed roughly.
        const edge = (e: number) => 1 - (0.05 * Math.max(0, Math.abs(e - 0.5) * 2 - 0.7)) / 0.3;
        const round = edge(u) * edge(r) * edge(d);
        const uu = 0.5 + (u - 0.5) * round;
        const [x, y] = archAt(t0 + (t1 - t0) * uu, 0);
        const [x1, y1] = archAt(t0 + (t1 - t0) * uu, thick);
        const rr = 0.5 + (r - 0.5) * round;
        const rough = 0.05 * (soft(x * 5 + c(3) * 30, y * 5, d * 4) - 0.5);
        q.setXYZ(
          v,
          bx + s * (x + (x1 - x) * rr + rough),
          by + y + (y1 - y) * rr + rough,
          bz + way * (open + face - (1 - (0.5 + (d - 0.5) * round)) * deep + rough),
        );
      }
      if (s * way > 0) {
        const ix = g.index as THREE.BufferAttribute;
        for (let v = 0; v < ix.count; v += 3) {
          const a = ix.getX(v);
          ix.setX(v, ix.getX(v + 1));
          ix.setX(v + 1, a);
        }
      }
      g.computeVertexNormals();
      p.add(g, null, [0, 0.05 + 0.2 * c(5), 0, 0]);
    }
}

/** Timber sets: two leaning props, a cap that takes the weight, boards behind it. */
function props(p: Piles) {
  PROPS.forEach((o, i) => {
    const foot = (s: number) => {
      const q = at(beside(o.s, s * o.foot));
      q.y += floorAt(o.s, s * o.foot) - 0.1;
      return q;
    };
    const top = (s: number) =>
      at(beside(o.s + 0.05 * s, s * o.top, o.high - o.thick + s * o.tip * 0.5));
    for (const s of [-1, 1]) p.timber.log(foot(s), top(s), o.thick, 0.12);
    const [l, r] = [-1, 1].map((s) =>
      at(beside(o.s + 0.03 * s, s * (o.top + 0.26), o.high + s * o.tip * 0.6)),
    );
    if (o.broken) {
      // Cracked in the middle: both halves hang in, and a third prop was put under them.
      const mid = l.clone().add(r).multiplyScalar(0.5);
      mid.y -= o.sag;
      const jag = at(beside(o.s, 0.06)).sub(at(beside(o.s, 0)));
      p.timber.log(l, mid.clone().add(jag), o.thick * 1.08, 0.1);
      p.timber.log(r, mid.clone().sub(jag), o.thick * 1.05, 0.1);
      const side = chanceAt(i, 77) > 0.5 ? 1 : -1;
      const q = at(beside(o.s + 0.24, side * (o.foot - 0.3)));
      const u = at(beside(o.s + 0.2, side * (o.foot - 0.42), o.high - 0.2));
      p.timber.log(q, u, o.thick * 0.8, 0.12);
    } else p.timber.log(l, r, o.thick * 1.1, 0.1);
    // Boards from this set to the next, over the roof and behind the props.
    const next = PROPS[i + 1];
    if (!next || next.s - o.s > 2.8) return;
    const n = 9;
    for (let j = 0; j < n; j++) {
      if (chanceAt(i, j, 5) > 0.8) continue;
      const x = ((j + 0.5) / n - 0.5) * 2 * (o.top + 0.12);
      const lift = o.high + o.thick * 1.1 + 0.025;
      const [a, b] = [
        at(beside(o.s - 0.18, x, lift + (o.tip * x) / 3)),
        at(beside(next.s + 0.2, x * 0.98, next.high + next.thick * 1.1 + 0.03)),
      ];
      p.timber.bar(a, b, 0.2 + 0.08 * chanceAt(i, j, 6), 0.035, {
        warp: 0.05,
        k: [chanceAt(i, j, 9), 0.4, 0, 0],
      });
    }
    for (const s of [-1, 1])
      for (let j = 0; j < 7; j++) {
        if (chanceAt(i, j, 11 + s) > 0.5) continue;
        const y = 0.35 + j * 0.3;
        const x = s * (o.foot + 0.13);
        p.timber.bar(
          at(beside(o.s - 0.15, x, y)),
          at(beside(next.s + 0.15, x, y + 0.08 * (chanceAt(i, j, 3) - 0.5))),
          0.035,
          0.2,
          {
            warp: 0.04,
            k: [chanceAt(i, j, 8 + s), 0.45, 0, 0],
          },
        );
      }
  });
}

/** The rock and the floor, in lengths, so what is behind you need not be drawn. */
function hollow(group: THREE.Group, skin: THREE.Material, fine: number) {
  const cuts = 8;
  const around = Math.round(64 * fine);
  for (let c = 0; c < cuts; c++) {
    const [s0, s1] = [(c / cuts) * LONG, ((c + 1) / cuts) * LONG];
    const wide = inGallery((s0 + s1) / 2) > 0.3 ? 1.6 : 1;
    const nu = Math.round(around * wide);
    const nv = Math.round((s1 - s0) * 7.5 * fine);
    const p = new Pile();
    // A little over the next length, so no crack of light shows between two.
    const s = (j: number) => s0 + ((s1 - s0 + (c < cuts - 1 ? 0.16 : 0)) * j) / nv;
    p.sheet(
      nu,
      nv,
      (i, j) => at(rockAt(s(j), 1 - i / nu)),
      (i, j) => {
        const u = Math.min(i / nu, 1 - i / nu);
        const drift = DRIFTS.some((d) => Math.abs(d.s - s(j)) < d.half + 0.2) ? 0.0 : 0;
        return [0, 0.55 * ease(0.09, 0, u) + drift, 0, 0];
      },
    );
    const across = Math.round(30 * wide * fine);
    // The first length begins outside, so the floor runs on from the yard's.
    const f = (j: number) => (c === 0 && j < 6 ? (j - 6) * 0.25 + s(6) * (j / 6) : s(j));
    p.sheet(
      across,
      nv,
      (i, j) => {
        const x = (i / across - 0.5) * 2 * (roomAt(f(j)).half + (f(j) < 0 ? -0.1 : 0.5));
        const q = at(beside(f(j), x));
        q.y += floorAt(f(j), x) - (f(j) < 0 ? 0.02 - f(j) * 0.05 : 0);
        return q;
      },
      (i) => {
        const x = Math.abs(i / across - 0.5) * 2;
        return [1, 0.5 * ease(0.75, 1, x), 0, 1 - ease(0.5, 0.8, x)];
      },
    );
    for (const d of DRIFTS)
      if (d.s >= s0 && d.s < s1) {
        const n = 14;
        p.sheet(
          n,
          10,
          (i, j) => {
            const x = d.side * (1 + (j / 10) * (d.deep + 1.4));
            const k = d.s + ((d.side > 0 ? i : n - i) / n - 0.5) * 2.7;
            const q = at(beside(k, x));
            q.y += floorAt(k, x * 0.3) + 0.02;
            return q;
          },
          (_, j) => [1, 0.3 + 0.5 * (j / 10), 0, 0],
        );
      }
    const m = p.mesh(skin);
    group.add(m);
  }
}

/** The gallery: heaps of ore, a stage of planks under the vein, ladders going up into the dark. */
function gallery(p: Piles) {
  const heap = (s: number, x: number, r: number, high: number, n: number) => {
    const foot = at(beside(s, x));
    p.stone.sheet(
      26,
      12,
      (i, j) => {
        const a = (i / 26) * -TAU;
        const d = (j / 12) * r;
        const bump = 0.22 * (soft(Math.cos(a) * d * 1.8 + 9, Math.sin(a) * d * 1.8, s) - 0.5);
        return foot
          .clone()
          .add(V(Math.cos(a) * d, high * (1 - (j / 12) ** 1.25) + bump - 0.06, Math.sin(a) * d));
      },
      () => [0.45, 0.1, 0, 0],
    );
    for (let i = 0; i < n; i++) {
      const [a, d] = [chanceAt(i, s) * TAU, Math.sqrt(chanceAt(i, s, 2)) * r * 1.12];
      const y = high * Math.max(0, 1 - (d / r) ** 1.25);
      const size = 0.05 + 0.2 * chanceAt(i, s, 3) ** 3;
      p.stone.lump(
        foot.clone().add(V(Math.cos(a) * d, y, Math.sin(a) * d)),
        size,
        [0.15, 0.1, 0, 0],
      );
    }
  };
  heap(56.5, 5.4, 2.1, 1.7, 230);
  heap(49, -4.9, 2.4, 1.5, 230);
  heap(DRIFTS[0].s, DRIFTS[0].side * 4.6, 1.1, 0.8, 70);
  // The stage: four tall props, planks across, one of them slipped.
  const stage = 2.9;
  for (const s of [51.5, 55.5])
    for (const x of [-5.6, -3.1]) {
      const foot = at(beside(s, x, -0.1));
      p.timber.log(foot, at(beside(s + 0.08, x + 0.1, stage)), 0.11);
      p.timber.log(at(beside(s, x, stage)), at(beside(s, x * 1.01, stage + 2.6)), 0.09);
    }
  for (const x of [-5.6, -3.1])
    p.timber.log(at(beside(51, x, stage)), at(beside(56, x, stage + 0.04)), 0.1);
  for (let i = 0; i < 15; i++) {
    if (i === 6) continue;
    const s = 51.2 + i * 0.33;
    const drop = i === 7 ? 0.35 : 0;
    p.timber.bar(
      at(beside(s, -5.95, stage + 0.13)),
      at(beside(s + 0.03, -2.75, stage + 0.13 - drop)),
      0.27,
      0.05,
      { warp: 0.05 },
    );
  }
  const ladder = (a: THREE.Vector3, b: THREE.Vector3, side: THREE.Vector3) => {
    for (const k of [-1, 1])
      p.timber.log(
        a.clone().addScaledVector(side, k * 0.22),
        b.clone().addScaledVector(side, k * 0.2),
        0.04,
        0,
        8,
      );
    const n = Math.round(a.distanceTo(b) / 0.33);
    for (let i = 1; i < n; i++) {
      const q = a.clone().lerp(b, i / n);
      p.timber.log(
        q.clone().addScaledVector(side, -0.27),
        q.clone().addScaledVector(side, 0.27),
        0.024,
        0,
        6,
      );
    }
  };
  const [tx, tz] = wayTo(52);
  ladder(at(beside(50.6, -2.3)), at(beside(51.6, -3.0, stage + 0.7)), V(tx, 0, tz));
  ladder(at(beside(55.4, -5.0, stage + 0.1)), at(beside(55.9, -5.4, 7.2)), V(tx, 0, tz));
  // Tools left against the rock, and a stop at the siding's end.
  const tool = (s: number, x: number, lean: number, pick: boolean) => {
    const [a, b] = [at(beside(s, x, 0.02)), at(beside(s + 0.1, x + lean, 1.05))];
    p.timber.log(a, b, 0.019, 0, 7);
    if (pick)
      p.iron.pipe(
        [-1, -0.5, 0, 0.5, 1].map((k) =>
          b.clone().add(V(tx * k * 0.3, -0.09 * k * k, tz * k * 0.3)),
        ),
        0.019,
        [0.7, 0, 0, 0],
        6,
        0.06,
      );
    else
      p.iron.bar(a, a.clone().add(V(0, 0.32, 0)), 0.25, 0.014, {
        up: V(1, 0, 0),
        k: [0.5, 0, 0, 0],
      });
  };
  tool(46.4, 5.3, 0.45, true);
  tool(46.9, 5.4, 0.4, false);
  tool(26.2, -1.32, -0.2, true);
  for (const k of [-0.42, 0.42])
    p.timber.log(at(beside(60.6, 2.7 + k, -0.1)), at(beside(60.7, 2.7 + k, 0.95)), 0.1);
  p.timber.log(at(beside(60.45, 1.9, 0.72)), at(beside(60.45, 3.5, 0.74)), 0.12);
}

/** A bulb in a wire cage on the one cable, and the air pipe along the other wall. */
function lines(p: Piles, bulbs: THREE.Group) {
  const wall = (s: number, up: number, side: number) => {
    const { half } = roomAt(s);
    return at(beside(s, side * (half - 0.2) * (1 - 0.0 * up), up));
  };
  const cable: THREE.Vector3[] = [];
  // It hangs from lamp to lamp, a hook between them.
  LAMPS.forEach((l, i) => {
    cable.push(at(beside(l.s, l.across, l.up + 0.24)));
    const next = LAMPS[i + 1];
    if (!next) return;
    for (const f of [0.17, 0.34, 0.5, 0.67, 0.84]) {
      const s = l.s + (next.s - l.s) * f;
      const g = inGallery(s);
      const edge = roomAt(s).half - 0.34;
      const across = THREE.MathUtils.lerp(edge, l.across + (next.across - l.across) * f, g);
      const sag = f === 0.5 ? 0 : 0.13;
      cable.push(at(beside(s, across, l.up + (next.up - l.up) * f + 0.24 - sag)));
    }
  });
  p.iron.pipe(cable, 0.011, [0, 0.75, 0, 0], 5, 0.35);
  for (const y of [0.52, 0.68]) {
    const r = y < 0.6 ? 0.055 : 0.03;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 40; s += 2) pts.push(wall(s, y + 0.03 * Math.sin(s * 1.3), -1));
    p.iron.pipe(pts, r, [0.12, 0.15, 0.6, 0], 10, 0.6);
    for (let s = 1; s < 40; s += 4) {
      const q = wall(s, y + 0.03 * Math.sin(s * 1.3), -1);
      const [x, z] = wayTo(s);
      p.iron.turned(
        [
          [0, -0.05],
          [r * 1.6, -0.05],
          [r * 1.6, 0.05],
          [0, 0.05],
        ],
        q,
        V(x, 0, z),
        [0.25, 0.1, 0.3, 0],
        10,
      );
    }
  }
  const glass = new THREE.SphereGeometry(0.036, 14, 10).scale(1, 1.35, 1);
  for (const l of LAMPS) {
    const q = at(beside(l.s, l.across, l.up));
    p.iron.pipe(
      [q.clone().add(V(0, 0.24, 0)), q.clone().add(V(0.01, 0.16, 0)), q.clone().add(V(0, 0.08, 0))],
      0.008,
      [0, 0.6, 0, 0],
      5,
      0.05,
    );
    p.iron.turned(
      [
        [0, 0.12],
        [0.024, 0.12],
        [0.03, 0.06],
        [0.075, 0.035],
        [0.078, 0.03],
        [0, 0.045],
      ],
      q,
      V(0, 1, 0),
      [0.15, 0, 0.2, 0],
      16,
    );
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      p.iron.pipe(
        [0, 1, 2, 3, 4].map((j) => {
          const r = [0.055, 0.062, 0.056, 0.034, 0.0][j];
          return q.clone().add(V(Math.cos(a) * r, 0.03 - j * 0.03, Math.sin(a) * r));
        }),
        0.0026,
        [0.3, 0, 0, 0],
        4,
        0.03,
      );
    }
    const bulb = new THREE.Mesh(
      glass,
      l.on
        ? new THREE.MeshBasicMaterial({ color: BULB.clone().multiplyScalar(9), fog: false })
        : inside(new THREE.MeshStandardMaterial({ color: '#2a2320', roughness: 0.25 })),
    );
    bulb.position.copy(q).y -= 0.03;
    bulbs.add(bulb);
  }
}

/** Sets a cart on the rails, `s` in, on a line of rails. */
function onRails(g: THREE.Object3D, s: number, line = TRACKS[0]) {
  const across = line.across(s);
  const [a, b] = [beside(s - 0.4, line.across(s - 0.4)), beside(s + 0.4, line.across(s + 0.4))];
  const [x, y, z] = beside(s, across);
  const dip = (bent(s, -1)[1] + bent(s, 1)[1]) / 2;
  g.position.set(x, y + BED + 0.03 + RAIL_HIGH + dip, z);
  g.rotation.set(
    0,
    Math.atan2(b[0] - a[0], b[2] - a[2]),
    (bent(s, 1)[1] - bent(s, -1)[1]) / GAUGE,
    'YXZ',
  );
}

export interface MineView {
  group: THREE.Group;
  /** The cart that works, for whoever pushes it. */
  cart: CartView;
  /** t: the clock (s); eye: where it is seen from, in the world. */
  update(t: number, eye: THREE.Vector3): void;
  dispose(): void;
}

/** Where the roof came down: the way ends there, in the dark. */
function fall(p: Pile) {
  for (let i = 0; i < 420; i++) {
    const c = (k: number) => chanceAt(i, 91, k);
    const up = c(1) ** 1.3;
    const s = FALLEN + (up - 0.35) * 2.6 + 0.9 * (c(2) - 0.5);
    const { half, high } = roomAt(s);
    p.lump(
      at(beside(s, (c(3) - 0.5) * 2 * half, up * high)),
      0.13 + 0.5 * c(4) ** 2.4,
      [0.1 * c(5), 0.35, 0, 0],
      c(4) > 0.6 ? 2 : 1,
    );
  }
}

/** The place behind the mouth. `phone`: rougher rock, no shadows; `open`: no fall of rock at its end. */
export function mineInside({ phone = false, open = false } = {}): MineView {
  const group = new THREE.Group();
  const skin = skins(inside);
  const rock = new THREE.Group();
  hollow(rock, skin.stone, phone ? 0.6 : 1);
  const p = piles();
  props(p);
  gallery(p);
  const bulbs = new THREE.Group();
  lines(p, bulbs);
  TRACKS.forEach((t, n) => {
    track(
      p,
      t.to - t.from,
      (d, x) => {
        const s = t.from + d;
        const q = beside(s, t.across(s) + x);
        return [q[0], q[1] + BED, q[2]];
      },
      10 + n * 20,
    );
  });
  arch(p.stone, beside(LONG, 0), -1, 0, 7);
  if (!open) fall(p.stone);
  const fixed = [p.stone.mesh(skin.stone), p.timber.mesh(skin.timber), p.iron.mesh(skin.iron)];
  group.add(rock, ...fixed, bulbs);
  for (const { track: line, s, full } of PARKED) {
    const c = mineCart(skin, s, full);
    onRails(c.group, s, TRACKS[line]);
    group.add(c.group);
  }
  const cart = mineCart(skin, 4, 1);
  group.add(cart.group);
  const dust = motes(phone ? 500 : 1500);
  group.add(dust);

  // Few real lights: they go to the lamps nearest the eye, and fade as they change over.
  const lamps = LAMPS.filter((l) => l.on).map((l) => at(beside(l.s, l.across, l.up - 0.03)));
  const lights = Array.from({ length: NEAREST }, (_, i) => {
    const l = new THREE.PointLight(BULB, 0, 16, 1.7);
    l.castShadow = !phone && i < 3;
    l.shadow.mapSize.set(512, 512);
    l.shadow.camera.near = 0.12;
    l.shadow.bias = -0.004;
    l.shadow.normalBias = 0.03;
    l.shadow.radius = 5;
    group.add(l);
    return l;
  });
  const own = new THREE.Vector3();
  const world = new THREE.Vector3();
  return {
    group,
    cart,
    update(t, eye) {
      MINE_AIR.uMineT.value = t;
      MINE_AIR.uIn.value.copy(group.matrixWorld).invert();
      own.copy(eye).applyMatrix4(MINE_AIR.uIn.value);
      const near = lamps.map((q, i) => ({ q, i, d: q.distanceTo(own) })).sort((a, b) => a.d - b.d);
      const edge = near[NEAREST]?.d ?? 99;
      for (let i = 0; i < NEAREST; i++) {
        const l = near[i];
        const u = MINE_AIR.uLampP.value[i];
        if (!l) {
          lights[i].intensity = 0;
          MINE_AIR.uLampC.value[i].setRGB(0, 0, 0);
          continue;
        }
        // Old wiring: each one trembles a little, by itself.
        const shake =
          1 - 0.1 * soft(t * 6, l.i * 9.1) - 0.5 * ease(0.93, 0.99, soft(t * 2.3, l.i * 5.7 + 40));
        const power = shake * ease(edge, edge - 6, l.d);
        lights[i].position.copy(l.q);
        lights[i].intensity = 9 * power;
        u.copy(world.copy(l.q).applyMatrix4(group.matrixWorld));
        MINE_AIR.uLampC.value[i].copy(BULB).multiplyScalar(9 * power);
      }
      const { s, full } = cartAt(t);
      onRails(cart.group, s);
      cart.roll(s);
      cart.load.visible = full > 0.02;
      cart.load.position.y = -(1 - full) * 0.5;
      // Every joint of the old rails gives it a knock.
      cart.group.rotation.z += 0.008 * Math.sin(s * 5.3);
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.PointLight) o.dispose();
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) m.dispose();
      });
    },
  };
}

/* ── Before the mouth ──────────────────────────────────────── */

const [COS, SIN] = [Math.cos(-MOUTH_AT.yaw), Math.sin(-MOUTH_AT.yaw)];
/** A spot of the pit's own ground in the mouth's metres. */
function pitGround(x: number, q: number): THREE.Vector3 {
  const { p } = mineAt(alongPit(x), MOUTH.turn + q);
  const [dx, dy, dz] = [p[0] - MOUTH_AT.p[0], p[1] - MOUTH_AT.p[1], p[2] - MOUTH_AT.p[2]];
  return V(dx * COS + dz * SIN, dy, -dx * SIN + dz * COS);
}
/** Where the road ends and the pit falls away, before the mouth. */
export const EDGE = 44;
/** How high the yard lies at a spot. */
export function yardAt(x: number, z: number): number {
  const worn = ease(2.4, 0.9, Math.abs(x));
  const bank = 0.9 * soft(x * 0.16 + 5, z * 0.13, 8) * ease(3, 9, Math.abs(x)) * ease(0, 5, z);
  return (
    bank +
    0.1 * (soft(x * 0.7, z * 0.7) - 0.5) * (1 - 0.6 * worn) +
    0.03 * (soft(x * 3.1, z * 3.1, 2) - 0.5) -
    0.03
  );
}

/** The lamp on a crooked iron arm over the mouth. */
function doorLamp(group: THREE.Group, skin: { iron: THREE.Material }, lit: boolean) {
  const p = new Pile();
  p.pipe(
    [V(0.5, 3.35, 0), V(0.5, 3.62, 0.5), V(0.46, 3.55, 0.85), V(0.46, 3.36, 0.9)],
    0.02,
    [0.1, 0, 0, 0],
    7,
    0.1,
  );
  p.turned(
    [
      [0, 0.1],
      [0.04, 0.09],
      [0.15, 0],
      [0.145, -0.005],
      [0, 0.05],
    ],
    V(0.46, 3.3, 0.9),
    V(0, 1, 0),
    [0.1, 0, 0, 0],
    20,
  );
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 14, 10),
    new THREE.MeshBasicMaterial({ color: BULB.clone().multiplyScalar(9), fog: false }),
  );
  bulb.position.set(0.46, 3.27, 0.9);
  group.add(p.mesh(skin.iron), bulb);
  if (!lit) return;
  const light = new THREE.PointLight(BULB, 26, 14, 1.7);
  light.position.set(0.46, 3.2, 0.95);
  group.add(light);
}

/** What stands before the mouth: the wall cut back, the arch, the rails out to the tip, a tin hut.
 * `lit`: its lamp gives light of its own; on Mars it only glows, as one light more slows everything.
 * `thin`: 2 for half the points each way. `ground`: with the wall and the road, or only what stands there. */
export function mineYard({ lit = true, thin = 1, ground = true } = {}): { group: THREE.Group } {
  const group = new THREE.Group();
  const skin = skins((m) => inPit(m, 0.12));
  const p = piles();
  const cols: number[] = [];
  for (
    let x = -YARD.wide;
    x < YARD.wide;
    x += thin * (Math.abs(x) < 7 ? 0.2 : Math.abs(x) < 14 ? 0.45 : 1)
  )
    cols.push(x);
  cols.push(YARD.wide);
  // Rows from high on the wall, down to its foot, over the road and a little down the next wall.
  const rows: number[] = [];
  const top = 0.27;
  for (let y = 0; y <= 1; y += thin / 150) rows.push(-top * (1 - y) ** 1.35);
  for (let y = thin / 90; y <= 1.001; y += thin / 90) rows.push(y * 0.345);
  for (let y = 1; y <= 8; y++) rows.push(0.345 + y * 0.008);
  const spot = (x: number, q: number) => {
    const g = pitGround(x, q);
    g.x = x;
    if (q > 0) {
      const on = ease(0.35, 0.33, q) * ease(YARD.wide, YARD.wide - 6, Math.abs(x));
      g.y += (yardAt(x, g.z) - g.y * 0.9 * 1) * on;
      return g;
    }
    const d = Math.hypot(x * 0.8, g.y);
    const cut = ease(15, 4.5, d);
    // Cut back and trimmed by hand where the way goes in; its own wall further off.
    const rough =
      0.9 * (soft(x * 0.5 + 3, g.y * 0.5, 6) - 0.5) +
      0.35 * (soft(x * 1.7, g.y * 1.9, 1) - 0.5) +
      0.14 * (soft(x * 5, g.y * 5, 1) - 0.5);
    const keep =
      ease(0, 1.2, g.y) *
      ease(YARD.wide, YARD.wide - 4, Math.abs(x)) *
      ease(YARD.high + 1, YARD.high - 4, g.y);
    g.z =
      THREE.MathUtils.lerp(g.z, -0.13 * g.y - 0.05, cut) +
      rough * keep * (0.35 + 0.65 * ease(1, 4, d)) * 1.3;
    return g;
  };
  const sheet = () =>
    p.stone.sheet(
      cols.length - 1,
      rows.length - 1,
      (i, j) => spot(cols[i], rows[rows.length - 1 - j]),
      (i, j) => {
        const q = rows[rows.length - 1 - j];
        const x = Math.abs(cols[i]);
        // Round the mouth and along the rails lies what came out of the mountain: grey, not sand.
        const z = q > 0 ? q * 128 : 0;
        const spill =
          q > 0
            ? ease(7.5, 1.2, x + 2.6 * soft(cols[i] * 0.4, z * 0.4, 5)) *
              (1 - 0.35 * ease(10, 40, z))
            : ease(11, 2.5, x + -q * 70);
        const own = 1 - 0.8 * spill;
        return [q > 0 ? 1 : 0, 0.3 * ease(0.012, 0, Math.abs(q)) * ease(1, 3, x), own, 0];
      },
      (i, j) => {
        const q = rows[rows.length - 1 - j];
        const g = spot((cols[i] + cols[i + 1]) / 2, q);
        return (
          q > 0.0 ||
          Math.abs(g.x) > OPENING.wide / 2 + 0.22 ||
          g.y > OPENING.high + 0.15 ||
          g.y > 1.35 + Math.sqrt(Math.max(0, 1 - (g.x / 1.72) ** 2)) * 1.6
        );
      },
    );
  if (ground) sheet();
  arch(p.stone, [0, 0, 0], 1, 0.12, 1);
  // Dry walls either side hold the scree back: field stones, no two alike, the big ones low.
  for (const s of [-1, 1])
    for (let row = 0; row < 6; row++)
      for (let i = 0; i < 15 - row * 1.6; i++) {
        const c = (k: number) => chanceAt(i + row * 20, s * 3 + 9, k);
        const x = s * (2.3 + (i + 0.5 * (row % 2) + 0.35 * c(1)) * 0.41);
        const z = 0.8 + 0.16 * c(7) - row * 0.06 + Math.max(0, Math.abs(x) - 3) * 0.1;
        const r = 0.36 - row * 0.02 + 0.09 * c(2);
        p.stone.lump(
          V(x, 0.1 + row * 0.25 + 0.06 * c(3), z),
          r,
          [0, 0.15 + 0.35 * c(8), 0.15, 0],
          thin > 1 ? 1 : 2,
        );
      }
  // Loose rock at the foot of everything.
  for (let i = 0; i < 300; i++) {
    const [a, b, c] = [chanceAt(i, 61), chanceAt(i, 62), chanceAt(i, 63)];
    const x = (a - 0.5) * 34;
    if (Math.abs(x) < 1.1) continue;
    const z = Math.abs(x) < 8 ? 0.9 + b ** 3 * 24 : 1 + b ** 3 * 16;
    p.stone.lump(V(x, yardAt(x, z), z), 0.05 + 0.33 * c ** 5, [0, 0.1, 0.4, 0]);
  }
  // Heaps of waste, tipped year after year beside the way.
  for (const [x, z, r, h] of [
    [-9.5, 25, 5.2, 2.6],
    [8.2, 34, 4.6, 2.2],
    [-5.8, 37, 3.4, 1.5],
  ]) {
    p.stone.sheet(
      40,
      16,
      (i, j) => {
        const a = (i / 40) * -TAU;
        const d = (j / 16) * r;
        const y =
          h * Math.max(0, 1 - (j / 16) ** 1.1) +
          0.5 * (soft(Math.cos(a) * d * 0.8 + x, Math.sin(a) * d * 0.8, 3) - 0.5);
        return V(
          x + Math.cos(a) * d * (1 + 0.2 * Math.sin(a * 3 + x)),
          y + yardAt(x, z) - 0.25,
          z + Math.sin(a) * d,
        );
      },
      () => [0.25, 0, 0.12, 0],
    );
    for (let i = 0; i < 150; i++) {
      const [a, d] = [chanceAt(i, x) * TAU, r * Math.sqrt(chanceAt(i, z)) * 1.05];
      p.stone.lump(
        V(
          x + Math.cos(a) * d,
          yardAt(x, z) - 0.05 + h * Math.max(0, 1 - (d / r) ** 1.1),
          z + Math.sin(a) * d,
        ),
        0.06 + 0.3 * chanceAt(i, 5, x) ** 4,
        [0, 0, 0.12, 0],
      );
    }
  }
  // The rails run straight out and over the edge, on a stage of timber.
  const end = EDGE + 4.6;
  track(
    p,
    end,
    (d, x) => {
      const y = d < EDGE - 1 ? 0.0 : 0;
      return [x + 0.0 * d, y, d];
    },
    60,
  );
  for (let z = EDGE - 2.4; z <= end; z += 2.2)
    for (const s of [-1, 1]) {
      p.timber.log(V(s * 1.5, -7.5, z - 1.2), V(s * 0.72, -0.2, z), 0.13);
      if (z + 2.2 <= end) p.timber.log(V(s * 1.25, -5, z), V(s * 0.8, -0.6, z + 2.2), 0.08);
    }
  for (let z = EDGE - 2.4; z <= end; z += 2.2)
    p.timber.log(V(-1.25, -0.2, z), V(1.25, -0.2, z), 0.12);
  for (const s of [-1, 1])
    p.timber.log(V(s * 0.42, -0.06, EDGE - 3), V(s * 0.42, -0.06, end + 0.3), 0.1);
  for (const s of [-1, 1])
    p.timber.log(V(s * 0.4, 0, end + 0.1), V(s * 0.4, 0.62, end + 0.2), 0.09);
  p.timber.log(V(-0.7, 0.5, end + 0.05), V(0.7, 0.52, end + 0.05), 0.11);
  // A tin hut against the rock: patched sheets on crooked poles.
  const tin = (a: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3, id: number) => {
    const n = u.clone().cross(v).normalize();
    const waves = Math.round(u.length() / 0.085);
    p.iron.sheet(
      waves * 4,
      5,
      (i, j) =>
        a
          .clone()
          .addScaledVector(u, i / (waves * 4))
          .addScaledVector(v, j / 5)
          .addScaledVector(
            n,
            0.017 * Math.sin((i / 4) * TAU) + 0.03 * (soft(i * 0.06 + id * 9, j * 0.7) - 0.5),
          ),
      () => [0.02 + 0.2 * chanceAt(id, 4), 0.05, chanceAt(id, 8), 0],
    );
  };
  const hut = V(-7.6, yardAt(-7.6, 5) - 0.05, 3.2);
  const [hw, hd, hh] = [3.4, 2.6, 2.5];
  for (const [x, z] of [
    [0, 0],
    [hw, 0],
    [0, hd],
    [hw, hd],
  ])
    p.timber.log(
      hut.clone().add(V(x, -0.2, z)),
      hut.clone().add(V(x, hh - 0.32 * (z / hd), z)),
      0.075,
    );
  for (let i = 0; i < 4; i++) {
    tin(
      hut.clone().add(V(-0.3 + i * 0.98, hh + 0.1, -0.35)),
      V(1.04, 0.01 * i, 0),
      V(0, -0.42, hd + 0.75),
      i,
    );
    if (i < 3)
      tin(
        hut.clone().add(V(i * 0.8, 0.05, hd + 0.03 + 0.02 * i)),
        V(0.86, 0, 0),
        V(0, hh - 0.45 - 0.1 * chanceAt(i, 2), 0),
        i + 10,
      );
    if (i < 3)
      tin(
        hut.clone().add(V(hw + 0.04, 0.06, 0.05 + i * 0.86)),
        V(0, 0, 0.9),
        V(0, hh - 0.42, 0),
        i + 20,
      );
  }
  for (const s of [0.6, 1.7, 2.8])
    p.stone.lump(hut.clone().add(V(s, hh + 0.02 - 0.16 * s * 0.4, 0.7 * s)), 0.17, [0, 0, 0.4, 0]);
  group.add(p.stone.mesh(skin.stone), p.timber.mesh(skin.timber), p.iron.mesh(skin.iron));
  // One lamp over the arch, so the way in can be found at night.
  doorLamp(group, skin, lit);
  // Two carts waiting outside: one full, one that will never roll again.
  const full = mineCart(skin, 12, 1);
  full.group.position.set(0, 0.03 + RAIL_HIGH, 14.5);
  const dead = mineCart(skin, 21, 0);
  dead.group.position.set(5.6, yardAt(5.6, 6) + 0.5, 6);
  dead.group.rotation.set(0.1, 0.5, 1.42);
  group.add(full.group, dead.group);
  return { group };
}

/** How near a ship must be for the mouth to be drawn (m). */
const SHOWS = 900;

/** The mouth as it stands in the Deep Mine on Mars, at the foot of its wall. */
export function mineMouth(): { group: THREE.Group; update(camera: THREE.Camera): void } {
  const { group } = mineYard({ lit: false, thin: 2, ground: false });
  // The dark behind the arch: nothing of the inside is there.
  const [w, spring] = [OPENING.wide / 2 + 0.1, OPENING.high - OPENING.wide / 2];
  const hole = new THREE.Shape();
  hole.moveTo(-w, -0.1).lineTo(w, -0.1).lineTo(w, spring).absarc(0, spring, w, 0, Math.PI, false);
  const dark = new THREE.Mesh(
    new THREE.ShapeGeometry(hole, 24),
    new THREE.MeshBasicMaterial({ color: 0x0a0706, fog: false }),
  );
  dark.position.z = 0.32;
  group.add(dark);
  group.position.set(...MOUTH_AT.p);
  group.rotation.y = MOUTH_AT.yaw;
  const [eye, at] = [new THREE.Vector3(), new THREE.Vector3()];
  return {
    group,
    update(camera) {
      group.visible = camera.getWorldPosition(eye).distanceTo(group.getWorldPosition(at)) < SHOWS;
    },
  };
}
