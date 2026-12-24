/**
 * The angular rings and the stations that keep them (docs/specs/drive-space.md, "Round 29: rings
 * with corners, and stations of their own"): portals, boost rings and sky stations cut from
 * straight copper beams, each with a shape of its own and only a few things on it. One golden dome
 * stands on each portal and on two of the three stations.
 */

import * as THREE from 'three';
import { HOOP_RADIUS } from '@/lib/art/space';
import { copperSkin, Forge, halos, nearAndFar, PULSE } from './copper';
import {
  antennaMast,
  bandDome,
  cup,
  eyeDome,
  porthole,
  portholeDome,
  stackDome,
  whips,
} from './flat-domes';
import { addBoostLights, portalHeart, SUN_DIR } from './props';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const about = (axis: THREE.Vector3, a: number) => new THREE.Quaternion().setFromAxisAngle(axis, a);
/** Rings are built lying flat, then stood up to face +z. */
const UPRIGHT = about(V(1, 0, 0), HALF);
/** Turns what stands on +y to stand outward, along +x. */
const OUTWARD = about(V(0, 0, 1), -HALF);

/** A ring of straight beams lying flat: its corners, how far its sides are from the middle, how
 * wide and deep a beam is. */
interface Cut {
  n: number;
  side: number;
  wide: number;
  deep: number;
}

const corner = ({ n, side }: Cut) => side / Math.cos(Math.PI / n);
const along = ({ n, side }: Cut) => 2 * side * Math.tan(Math.PI / n);

/** One side of a cut ring, facing +x: a dark beam, a proud copper plate and a line of light. */
function sidePlate(f: Forge, c: Cut, len = along(c) * 0.86) {
  const { side, wide, deep } = c;
  f.box([wide, deep, len], [side, -deep / 2, 0], 'burnt', { plate: wide * 0.8 });
  f.box([wide * 0.5, deep * 1.3, len * 0.72], [side + wide * 0.42, -deep * 0.65, 0], 'copper', {
    plate: wide * 0.7,
  });
  // Shoulders on both faces, so the plate reads as laid on and not drawn on.
  for (const s of [-1, 1])
    f.box(
      [wide * 0.62, deep * 0.16, len * 0.5],
      [side - wide * 0.06, s * deep * 0.56 - deep * 0.08, 0],
      'sand',
      { plate: wide * 0.6 },
    );
  f.box([wide * 0.07, deep * 0.1, len * 0.8], [side - wide * 0.54, -deep * 0.05, 0], 'neon');
}

/** The joint at a corner, facing +x. */
function knuckle(f: Forge, c: Cut) {
  const r = corner(c);
  f.box([c.wide * 1.5, c.deep * 1.16, c.wide * 1.3], [r, -c.deep * 0.58, 0], 'iron');
  f.box(
    [c.wide * 0.9, c.deep * 1.36, c.wide * 0.7],
    [r + c.wide * 0.35, -c.deep * 0.68, 0],
    'sand',
  );
}

/** Puts something standing on +y on the outside of a ring, `r` out, along +x. */
const outside = (f: Forge, r: number, build: () => void) => f.at(r, 0, 0, OUTWARD, build);

/** A flared seat under a dome that stands in the open, where you can see it from below. */
function seated(f: Forge, r: number, dome: (f: Forge, r: number, n?: number) => void, n?: number) {
  f.shaft([r * 0.55, r * 1.16, r * 0.2], [0, -r * 0.2, 0], 'copper', { seg: 24, plate: r * 0.3 });
  dome(f, r, n);
}

/** Round windows on both faces of a side. */
function windows(f: Forge, c: Cut, n: number, r: number) {
  const step = (along(c) * 0.52) / Math.max(1, n - 1);
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1])
      f.at(
        c.side - c.wide * 0.06,
        s * c.deep * 0.66,
        (i - (n - 1) / 2) * step,
        about(V(0, 0, 1), s * HALF),
        () => porthole(f, r),
      );
}

/* ── The portals ───────────────────────────────────────────── */

export const PORTAL_CUTS = ['plates', 'brackets', 'horns'] as const;
export type PortalCut = (typeof PORTAL_CUTS)[number];

/** Six heavy plates held in a hexagon, pistons at the corners, the golden dome on top. */
function plates(f: Forge) {
  const c: Cut = { n: 6, side: 71, wide: 13, deep: 19 };
  f.round(6, () => {
    sidePlate(f, c);
    windows(f, c, 3, 2.7);
  });
  f.round(
    6,
    (i) => {
      knuckle(f, c);
      const r = corner(c) + 8;
      f.bar(V(r, 0, 0), V(r + 15, 0, 0), 5, 'copper', 10);
      outside(f, r + 14, () => {
        if (i === 1) f.gilded(() => seated(f, 17, stackDome));
        else if (i === 4) antennaMast(f, 30, 10);
        else if (i % 3 === 2) seated(f, 12, portholeDome, 10);
        else f.shaft([7, 4.5, 7], [0, 0, 0], 'burnt', { seg: 6 });
      });
      f.lamp(corner(c) - 11, 0, 0, 34, 1.1, 9);
    },
    Math.PI / 6 - TAU / 6,
  );
}

/** Two great brackets with open air between them, a truss behind each and the pulse running in it. */
function brackets(f: Forge) {
  const c: Cut = { n: 8, side: 72, wide: 11, deep: 16 };
  for (const [half, s] of [
    [0, 1],
    [Math.PI, -1],
  ] as const)
    f.at(0, 0, 0, half, () =>
      f.at(9, 0, 0, 0, () => {
        for (const k of [-1, 0, 1]) f.at(0, 0, 0, (k * TAU) / 8, () => sidePlate(f, c));
        for (const k of [-1.5, -0.5, 0.5, 1.5]) f.at(0, 0, 0, (k * TAU) / 8, () => knuckle(f, c));
        // The spine: a truss standing off the bracket, joined to it by struts.
        const at = (k: number, r: number) => V(Math.cos(k) * r, 0, Math.sin(k) * r);
        const far = 100;
        for (const k of [-1, 1]) {
          f.truss(at(0, far), at((k * TAU) / 8, far - 4), 7, 0.9, 'sand');
          f.bar(at((k * TAU) / 8, 76), at((k * TAU) / 8, far - 2), 3, 'iron', 6);
        }
        f.bar(at(0, 78), at(0, far), 4, 'iron', 6);
        // The pulse comes in at one end and leaves at the other.
        const line = [-1.62, -1, -0.5, 0, 0.5, 1, 1.62].map((k): [number, number, number] => {
          const p = at((k * TAU) / 8, Math.abs(k) > 1.5 ? 84 : 91);
          return [p.x, 5.5, p.z];
        });
        f.conduit(line, 1.7);
        outside(f, far + 2, () => {
          if (s > 0) f.gilded(() => seated(f, 18, portholeDome, 14));
          else antennaMast(f, 36, 12);
        });
        for (const k of [-1, 1])
          f.lamp(...(at((k * TAU) / 8, 64).toArray() as [number, number, number]), 36, 1.2, 10);
        for (const k of [-1.62, 1.62]) {
          const p = at((k * TAU) / 8, 79);
          f.lamp(p.x, 0, p.z, 24, 1.2, 15);
        }
      }),
    );
}

/** A thin twelve-sided ring with three long horns, the golden dome in the crook of one. */
function horns(f: Forge) {
  const c: Cut = { n: 12, side: 71, wide: 9, deep: 13 };
  f.round(12, () => sidePlate(f, c));
  f.round(12, () => knuckle(f, c), Math.PI / 12);
  f.round(
    3,
    (i) => {
      // A blade in three steps, each narrower, running out to a lit tip.
      outside(f, 74, () => {
        f.box([20, 24, 40], [0, 0, 0], 'burnt', { taper: 0.74, plate: 8 });
        f.box([12, 28, 27], [0, 22, 0], 'copper', { taper: 0.62, plate: 7 });
        f.box([6, 26, 13], [0, 48, 0], 'sand', { taper: 0.3, plate: 5 });
        for (const s of [-1, 1])
          for (const [y, x, z] of [
            [22.5, 6.6, 0],
            [48.5, 3.6, 0],
          ])
            f.box([0.9, 0.9, y > 30 ? 13 : 28], [s * x, y, z], 'neon');
        for (const s of [-1, 1]) f.at(s * 9, 9, 0, s > 0 ? 0 : Math.PI, () => porthole(f, 5));
        f.lamp(0, 78, 0, 26, 1, 14);
      });
      f.lamp(60, 0, 0, 40, 1.2, 0);
      for (const s of [-1, 1])
        f.at(0, 0, 0, s * 0.56, () =>
          outside(f, 77, () => {
            if (i === 0 && s > 0) f.gilded(() => seated(f, 19, bandDome));
            else if (i === 1 && s < 0) seated(f, 12, portholeDome, 10);
            else if (i === 2 && s > 0) whips(f, 34);
          }),
        );
    },
    HALF,
  );
}

const PORTAL_BUILD: Record<PortalCut, (f: Forge) => void> = { plates, brackets, horns };

/** A ring's halos, slowly breathing on the shared clock. */
function shine(g: THREE.Group, f: { spills: Forge['spills'] }) {
  g.add(halos(f.spills, PULSE));
}

/**
 * A portal cut from straight beams, facing +z like props.ts `portal`, with the same warm swirl and
 * small satellites: move it with turnPortal. `yaw` is how it will be turned, so the sun falls right.
 */
export function cutPortal(cut: PortalCut, yaw = 0): THREE.Group {
  const g = new THREE.Group();
  const sun = SUN_DIR.clone().applyAxisAngle(V(0, 1, 0), -yaw);
  const { works, spills } = nearAndFar(
    (f) => f.at(0, 0, 0, UPRIGHT, () => PORTAL_BUILD[cut](f)),
    sun,
    [],
    copperSkin(),
    V(0, 0, 0),
    120,
    () => {},
  );
  g.add(works);
  shine(g, { spills });
  g.userData.cut = cut;
  portalHeart(g, 70);
  return g;
}

/* ── The boost rings ───────────────────────────────────────── */

/** How many corners each boost ring has, one after another along the chain. */
export const HOOP_CORNERS = [6, 4, 8, 5] as const;

/**
 * The k-th boost ring of the chain: straight copper beams with braced corners round the same
 * chasing light, turning inner lines and funnel as ever (props.ts `spinHoop` moves them).
 */
export function hoop(k = 0, r = HOOP_RADIUS): THREE.Group {
  const g = new THREE.Group();
  const n = HOOP_CORNERS[k % HOOP_CORNERS.length];
  const c: Cut = { n, side: r + 0.9, wide: 1.8, deep: 3 };
  const f = new Forge();
  f.at(0, 0, 0, UPRIGHT, () => {
    // One corner straight up.
    f.round(n, () => sidePlate(f, c), HALF + Math.PI / n);
    f.round(
      n,
      (i) => {
        knuckle(f, c);
        const out = corner(c) + 1;
        // A few fins, never the same on two shapes.
        if (n === 4) f.box([4, 1.4, 1.1], [out + 1.6, -0.7, 0], 'copper', { taper: 0.7 });
        if (n === 5) f.bar(V(out, 0, 0), V(out + 4.5, 0, 0), 0.5, 'sand', 6);
        if (n === 6 && i % 2 === 0) outside(f, out + 0.6, () => seated(f, 2.2, bandDome));
        if (n === 8 && i % 2 === 0) f.box([2.4, 4.4, 2.4], [out + 0.6, -2.2, 0], 'copper');
      },
      HALF,
    );
  });
  g.add(f.finish(SUN_DIR, [], [], copperSkin()));
  g.userData.corners = n;
  addBoostLights(g, r, n);
  return g;
}

/* ── The stations ──────────────────────────────────────────── */

export const STATION_CUTS = ['wheel', 'needle', 'shell'] as const;
export type StationCut = (typeof STATION_CUTS)[number];

interface StationPlan {
  still(f: Forge): void;
  /** What turns about the station's own long axis (+y as built). */
  turning(f: Forge): void;
  /** How long its hub is, and so where ships dock. */
  hub: number;
}

/** An angular drum on +y: straight sides, a dark waist, a line of light and windows round it. */
function drum(f: Forge, n: number, r: number, h: number, y: number) {
  f.at(0, y, 0, 0, () => {
    f.shaft([r * 0.93, r * 0.93, h * 0.94], [0, h * 0.03, 0], 'iron', { seg: n });
    f.shaft([r * 0.86, r, h * 0.2], [0, 0, 0], 'sand', { seg: n, plate: 9 });
    f.shaft([r, r * 0.84, h * 0.24], [0, h * 0.76, 0], 'copper', { seg: n, plate: 9 });
    f.round(
      n,
      () => {
        const side = r * 0.93 * Math.cos(Math.PI / n);
        const wide = 2 * r * Math.sin(Math.PI / n);
        f.box([2, h * 0.5, wide * 0.7], [side + 0.6, h * 0.23, 0], 'copper', { plate: 8 });
        const m = Math.max(1, Math.round(wide / 13));
        for (let i = 0; i < m; i++)
          f.at(side + 1.8, h * 0.48, ((i - (m - 1) / 2) * wide * 0.62) / m, 0, () =>
            porthole(f, Math.min(3.4, h * 0.13)),
          );
        f.box([0.8, 0.8, wide * 0.78], [side + 1.2, h * 0.21, 0], 'neon');
        f.lamp(side + 12, h * 0.4, 0, 30, 0.8, 0);
      },
      // A lathe's first corner is at +z.
      HALF + Math.PI / n,
    );
  });
}

const STATIONS: Record<StationCut, StationPlan> = {
  /** A six-sided wheel turning round a drum, a dome on every other corner, one of them gold. */
  wheel: {
    hub: 92,
    still(f) {
      drum(f, 6, 27, 40, -20);
      f.shaft([17, 13, 12], [0, 20, 0], 'burnt', { seg: 6 });
      f.shaft([12, 17, 12], [0, -32, 0], 'burnt', { seg: 6 });
      f.shaft([11, 11, 14], [0, 32, 0], 'iron', { seg: 12 });
      f.shaft([11, 11, 14], [0, -46, 0], 'iron', { seg: 12 });
      for (const y of [38, -40]) f.hoop(11.6, 0.6, y, 'neon', 0, TAU, 24);
    },
    turning(f) {
      const c: Cut = { n: 6, side: 92, wide: 15, deep: 22 };
      f.round(6, () => {
        sidePlate(f, c);
        windows(f, c, 5, 3);
      });
      f.round(
        6,
        (i) => {
          knuckle(f, c);
          const r = corner(c);
          if (i % 2 === 0) {
            f.truss(V(29, 0, 0), V(r - 10, 0, 0), 9, 1, 'sand');
            f.conduit(
              [
                [28, 7.5, 0],
                [60, 7.5, 0],
                [r - 6, 12, 0],
              ],
              1.9,
            );
            outside(f, r + 9, () => {
              if (i === 0) f.gilded(() => seated(f, 23, stackDome));
              else if (i === 2) seated(f, 21, portholeDome, 14);
              else seated(f, 20, bandDome);
            });
          } else if (i === 3) outside(f, r + 9, () => antennaMast(f, 44, 14));
          f.lamp(r - 14, 0, 0, 44, 1.2, 14);
        },
        Math.PI / 6,
      );
    },
  },
  /** A tall needle of angular drums, a thin square ring turning at its waist, gold at its head. */
  needle: {
    hub: 104,
    still(f) {
      drum(f, 8, 40, 34, -4);
      drum(f, 6, 27, 28, 36);
      drum(f, 4, 21, 30, -44);
      f.shaft([13, 13, 14], [0, 28, 0], 'iron', { seg: 8 });
      f.shaft([13, 13, 14], [0, -16, 0], 'iron', { seg: 8 });
      f.at(0, 63, 0, 0, () => f.gilded(() => seated(f, 22, portholeDome, 14)));
      f.at(0, 74, 0, 0, () => antennaMast(f, 62, 13));
      // The long foot, stepping down to a lit point.
      f.shaft([8, 15, 32], [0, -76, 0], 'burnt', { seg: 4 });
      f.shaft([3, 7, 40], [0, -116, 0], 'copper', { seg: 4 });
      f.shaft([0.4, 2.6, 34], [0, -150, 0], 'sand', { seg: 4 });
      f.lamp(0, -152, 0, 20, 1, 16, 2.2);
      for (const a of [0.4, 0.4 + Math.PI])
        f.at(0, 12, 0, a, () => {
          f.truss(V(38, 0, 0), V(86, 0, 0), 8, 0.9, 'sand');
          f.at(88, 0, 0, OUTWARD, () => cup(f, 17));
        });
    },
    turning(f) {
      const c: Cut = { n: 4, side: 62, wide: 7, deep: 9 };
      f.at(0, -27, 0, 0, () => {
        f.round(4, () => sidePlate(f, c));
        f.round(
          4,
          (i) => {
            knuckle(f, c);
            f.bar(V(16, 0, 0), V(corner(c) - 4, 0, 0), 2.6, 'iron', 6);
            if (i % 2) outside(f, corner(c) + 5, () => seated(f, 11, bandDome));
            f.lamp(corner(c) - 7, 0, 0, 30, 1, 11);
          },
          Math.PI / 4,
        );
      });
    },
  },
  /** One great eye held in two angular shells that turn round it like hands round a lamp. */
  shell: {
    hub: 96,
    still(f) {
      drum(f, 12, 34, 22, -11);
      for (const s of [1, -1])
        f.at(0, s * 10, 0, about(V(1, 0, 0), s > 0 ? 0 : Math.PI), () => {
          if (s > 0) eyeDome(f, 32);
          else portholeDome(f, 30, 16);
        });
      f.conduit(
        [
          [36, 0, 0],
          [30, 0, 22],
          [0, 0, 37],
          [-30, 0, 22],
          [-36, 0, 0],
        ],
        1.6,
      );
    },
    turning(f) {
      const c: Cut = { n: 8, side: 80, wide: 9, deep: 40 };
      const band = { ...c, wide: 11, deep: 15 };
      for (const half of [0, Math.PI])
        f.at(0, 0, 0, half, () => {
          for (const k of [-1, 0, 1])
            f.at(0, 0, 0, (k * TAU) / 8, () => {
              // Two slim bands with a dark waist between them, lit, and windows along it.
              for (const y of [-1, 1]) f.at(0, y * 17, 0, 0, () => sidePlate(f, band));
              f.box([7, 26, along(c) * 0.8], [c.side - 1, -13, 0], 'iron');
              for (const y of [-6.4, 6.4])
                f.box([0.8, 0.8, along(c) * 0.76], [c.side + 2.8, y - 0.4, 0], 'neon');
              for (const z of [-18, -9, 0, 9, 18])
                f.at(c.side + 2.7, 0, z, 0, () => porthole(f, 3));
              f.lamp(c.side - 14, 0, 0, 46, 1.1, 0);
            });
          for (const k of [-0.5, 0.5]) f.at(0, 0, 0, (k * TAU) / 8, () => knuckle(f, c));
          for (const k of [-1, 1])
            f.at(0, 0, 0, (k * TAU) / 8, () =>
              f.truss(V(33, 0, 0), V(c.side - 6, 0, 0), 7, 0.8, 'sand'),
            );
          outside(f, c.side + 9, () => (half ? whips(f, 46) : antennaMast(f, 40, 13)));
          for (const k of [-1.5, 1.5])
            f.at(0, 0, 0, (k * TAU) / 8, () => f.lamp(c.side + 4, 0, 0, 30, 1.2, 16));
        });
    },
  },
};

/** Which way each station's long axis points: the wheel lies on its side, the others stand. */
const LYING: Record<StationCut, boolean> = { wheel: true, needle: false, shell: false };

/**
 * A sky station. Its body keeps still and its ring turns: call userData.turn(t). `hub` and `dock`
 * say how far out along which of its axes ships dock. `yaw` is how the scene will turn it.
 */
export function cutStation(cut: StationCut, yaw = 0): THREE.Group {
  const g = new THREE.Group();
  const plan = STATIONS[cut];
  const lay = LYING[cut] ? UPRIGHT : new THREE.Quaternion();
  const sun = SUN_DIR.clone()
    .applyAxisAngle(V(0, 1, 0), -yaw)
    .applyQuaternion(lay.clone().invert());
  const metal = copperSkin();
  const body = new THREE.Group();
  body.quaternion.copy(lay);
  g.add(body);
  const parts = [plan.still, plan.turning].map((build) => {
    const { works, spills } = nearAndFar(build, sun, [], metal, V(0, 0, 0), 150, () => {});
    const part = new THREE.Group();
    part.add(works);
    shine(part, { spills });
    body.add(part);
    return part;
  });
  g.userData.cut = cut;
  g.userData.hub = plan.hub;
  g.userData.dock = LYING[cut] ? 'z' : 'x';
  g.userData.turn = (t: number) => {
    parts[1].rotation.y = t * 0.05;
  };
  return g;
}
