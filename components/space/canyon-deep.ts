/**
 * The old mine past its works (docs/specs/drive-canyon-race.md): a train that still runs on a timber
 * line along the wall, ore buckets hanging from a cable, side tunnels with a lamp in each, and
 * a great wheel. Asked 2026-12-27: "improve again … the race in the
 * mines"; "like abandoned mines vibes". The tubes and the round rooms are canyon-mine.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import {
  besideCanyon,
  canyonHalf,
  canyonProfile,
  caveRoof,
  PORTALS,
} from '@/lib/art/space-canyon-land';
import { beside, RUST, settle, V } from './canyon-mine';
import { Forge, halos } from './copper';
import { AIR, inAir } from './mars-air';
import { later } from './slices';

const smooth = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** The train's line, on trestles along the left wall; at both ends it goes into the rock. */
export const LINE = { from: 3600, to: 3930 };
/** A place on its rails, `d` metres to the side. */
export function railAt(s: number, d = 0): THREE.Vector3 {
  const into = 30 * (smooth(LINE.from + 34, LINE.from, s) + smooth(LINE.to - 34, LINE.to, s));
  const off = canyonHalf(s) + 5 + into + d;
  const [x, z] = besideCanyon(s, off);
  return V(x, canyonProfile(s, canyonHalf(s)) + 9 + Math.sin(s * 0.021), z);
}
/** The cable the buckets hang from, high over the middle of the way, between the pillars. */
export const CABLE = { from: 3596, to: 3934, off: 0, every: 42 };
export function cableAt(s: number): THREE.Vector3 {
  const [x, z] = besideCanyon(s, CABLE.off);
  const u = ((s - CABLE.from) / CABLE.every) % 1;
  return V(x, canyonProfile(s, 0) + 33 - 4 * 2.6 * u * (1 - u), z);
}

function line(f: Forge) {
  const step = 5.5;
  for (let s = LINE.from; s < LINE.to; s += step) {
    for (const d of [-1.1, 1.1]) f.bar(railAt(s, d), railAt(s + step, d), 0.24, 'iron');
    for (const d of [-1.5, 1.5]) {
      const [a, b] = [railAt(s, d), railAt(s + step, d)];
      f.bar(a.setY(a.y - 0.9), b.setY(b.y - 0.9), 0.7, 'burnt');
    }
    for (const k of [0, 0.5]) {
      const [a, b] = [railAt(s + k * step, -2.2), railAt(s + k * step, 2.2)];
      f.bar(a.setY(a.y - 0.35), b.setY(b.y - 0.35), 0.36, 'burnt');
    }
  }
  // Trestles, each with its cross, and a lamp on every third.
  for (let s = LINE.from + 30, i = 0; s < LINE.to - 28; s += 13, i++) {
    const foot = (d: number) => {
      const p = railAt(s, d);
      const off = canyonHalf(s) + 5 + d;
      return p.setY(canyonProfile(s, off) - 2);
    };
    const [a, b] = [railAt(s, -1.6), railAt(s, 1.6)];
    f.bar(foot(-3.6), a, 0.75, 'burnt');
    f.bar(foot(3.6), b, 0.75, 'burnt');
    f.bar(foot(-3).lerp(a, 0.25), foot(3).lerp(b, 0.85), 0.4, 'burnt');
    f.bar(foot(3).lerp(b, 0.25), foot(-3).lerp(a, 0.85), 0.4, 'burnt');
    if (i % 3) continue;
    const top = railAt(s, -2.4);
    f.bar(top, top.clone().setY(top.y + 4), 0.3, 'iron');
    f.shaft([0.6, 0.4, 1.1], [top.x, top.y + 3.6, top.z], 'neon', { seg: 8 });
    f.lamp(top.x, top.y + 4, top.z, 34, 1.3, 9);
  }
}

function cable(f: Forge) {
  for (let s = CABLE.from; s < CABLE.to; s += 6) f.bar(cableAt(s), cableAt(s + 6), 0.22, 'iron');
  // Hung from the roof on iron hooks.
  for (let s = CABLE.from + CABLE.every; s < CABLE.to - 5; s += CABLE.every) {
    const p = cableAt(s);
    f.bar(p, V(p.x, caveRoof(s, CABLE.off) + 3, p.z), 0.6, 'burnt');
    f.box([2.6, 0.8, 1.6], [p.x, p.y + 0.2, p.z], 'iron');
  }
}

/** A side tunnel: a square set of heavy timber round the dark, one lamp, a heap by its door. */
function portal(f: Forge, { s, side }: (typeof PORTALS)[number], i: number) {
  beside(f, s, side * (canyonHalf(s) + 12), 0, 0, () => {
    const x = side * 3;
    f.box([9, 15, 13], [side * 6, -3, 0], 'iron');
    for (const d of [0, 3.4]) {
      for (const z of [-6.4, 6.4])
        f.bar(V(x - side * d, -4, z * 1.06), V(x - side * d, 11.4, z * 0.94), 1.5, 'burnt');
      f.bar(V(x - side * d, 11.8, -8.4), V(x - side * d, 11.8 + (i % 2), 8.4), 1.6, 'burnt');
      for (const z of [-1, 1])
        f.bar(V(x - side * d, 7.6, z * 6.2), V(x - side * d, 11.4, z * 3), 0.8, 'burnt');
    }
    // Warm light far inside, and the lamp over the door.
    f.box([0.5, 7.4, 6.4], [x - side * 1.7, 0.4, 0], 'deep', { taper: 0.8 });
    f.bar(V(x - side * 3.4, 11, 0), V(x - side * 5.4, 10.6, 0), 0.3, 'iron');
    f.shaft([0.9, 0.5, 1.5], [x - side * 5.4, 8.8, 0], 'neon', { seg: 8 });
    f.lamp(x - side * 5.6, 9, 0, 40, 1.7, 15);
    for (const z of [-1.1, 1.1])
      f.bar(V(x - side * 2, 0.5, z), V(x - side * 12, -0.6, z), 0.24, 'iron');
    for (let k = 0; k < 5; k++)
      f.shaft(
        [1.8 - 0.2 * k, 0.5, 1.4],
        [x - side * (5 + k), -0.6, 8.6 + 2 * Math.sin(k * 2.2)],
        k % 2 ? 'copper' : 'burnt',
        { seg: 6 },
      );
  });
}

const WHEEL = { s: 3728, r: 11 };
/** The frame the great wheel turns in. */
const wheelAt = () => {
  const off = -(canyonHalf(WHEEL.s) + 9);
  const [x, z] = besideCanyon(WHEEL.s, off);
  return { off, at: V(x, canyonProfile(WHEEL.s, off) + 8, z) };
};
function frame(f: Forge) {
  beside(f, WHEEL.s, wheelAt().off, 8, 0, () => {
    for (const x of [-2.6, 2.6])
      for (const z of [-7, 7]) f.bar(V(x * 1.3, -11, z), V(x, 0, 0), 1, 'burnt');
    f.bar(V(-3.4, 0, 0), V(3.4, 0, 0), 1.3, 'iron');
    f.shaft([0.9, 0.5, 1.5], [5.4, 1, -7], 'neon', { seg: 8 });
    f.bar(V(5.4, -11, -7), V(5.4, 2.8, -7), 0.4, 'burnt');
    f.lamp(5.6, 1.6, -7, 40, 1.8, 14);
  });
}

/** What moves is dressed once, dark metal with something bright in it. */
function parts() {
  const dark = inAir(new THREE.MeshLambertMaterial({ color: 0x4a2c1c, flatShading: true }), {
    key: 'canyon-train',
    ownSand: true,
  });
  const ore = inAir(new THREE.MeshBasicMaterial({ color: 0xffa23c, toneMapped: false }), {
    key: 'canyon-ore',
    ownSand: true,
  });
  const lump = (r: number, [x, y, z]: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r), ore);
    m.position.set(x, y, z);
    return m;
  };
  const box = (w: number, h: number, l: number, y: number, flare = 1) => {
    const g = new THREE.CylinderGeometry(Math.SQRT1_2 * flare, Math.SQRT1_2, 1, 4);
    g.rotateY(Math.PI / 4);
    g.scale(w, h, l);
    const m = new THREE.Mesh(g, dark);
    m.position.y = y;
    return m;
  };
  return { dark, lump, box };
}

export interface DeepView {
  group: THREE.Group;
  /** `you` is how far along the loop you race, or null: the buckets swing as you go under them. */
  update(t: number, dt?: number, you?: number | null): void;
}

export function deepView(): DeepView {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  const lot = (name: string, build: (f: Forge) => void) =>
    later(() => {
      const f = new Forge(false, RUST);
      build(f);
      spills.push(...settle(group, f, name));
    });
  lot('line', line);
  lot('deep', (f) => {
    cable(f);
    PORTALS.forEach((p, i) => {
      portal(f, p, i);
    });
    frame(f);
  });

  const { dark, lump, box } = parts();
  const moving = new THREE.Group();
  moving.userData.moving = true;
  const train = Array.from({ length: 6 }, (_, i) => {
    const car = new THREE.Group();
    car.add(box(3, 0.4, 5.2, 0.7));
    if (i) {
      car.add(box(2.6, 2.2, 4.4, 2, 1.25), lump(1.2, [0, 2.9, -0.9]), lump(1, [0.2, 3, 1]));
    } else car.add(box(2.6, 3.4, 4, 2.6, 0.9), lump(0.75, [0, 2.6, 2.4]));
    return car;
  });
  const buckets = Array.from({ length: 9 }, () => {
    const b = new THREE.Group();
    b.add(box(0.25, 5, 0.25, -2.5), box(3.2, 3.2, 3.2, -6.4, 1.3), lump(1.7, [0, -4.9, 0]));
    return b;
  });
  const wheel = new THREE.Group();
  wheel.position.copy(wheelAt().at);
  const [wx, wz] = besideCanyon(WHEEL.s + 1, wheelAt().off);
  const yaw = Math.atan2(wx - wheel.position.x, wz - wheel.position.z);
  const spin = new THREE.Group();
  for (const x of [-1.5, 1.5]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(WHEEL.r, 0.5, 5, 28), dark);
    hoop.rotation.y = Math.PI / 2;
    hoop.position.x = x;
    spin.add(hoop);
  }
  for (let i = 0; i < 12; i++) {
    const arm = new THREE.Group();
    arm.rotation.x = (i / 12) * Math.PI * 2;
    const paddle = box(4.4, 0.35, 2.6, WHEEL.r - 0.4);
    arm.add(paddle);
    if (i % 2) arm.add(box(0.6, WHEEL.r, 0.6, WHEEL.r / 2));
    spin.add(arm);
  }
  wheel.rotation.y = yaw;
  wheel.add(spin);
  moving.add(...train, ...buckets, wheel);
  group.add(moving);

  later(() => group.add(halos(spills, AIR.uAirT)));
  const run = LINE.to - LINE.from - 12;
  const swing = buckets.map(() => 0);
  const view: DeepView = {
    group,
    update(t, dt = 0, you = null) {
      train.forEach((car, i) => {
        // In at one end, and a while later out of the other.
        const d = ((t * 24) % (run + 150)) - i * 6;
        car.visible = d > 0 && d < run;
        const s = LINE.from + Math.max(0, Math.min(run, d));
        car.position.copy(railAt(s));
        car.position.y += 0.1 * Math.sin(s * 1.1);
        const on = railAt(s + 2);
        car.rotation.y = Math.atan2(on.x - car.position.x, on.z - car.position.z);
      });
      const long = CABLE.to - CABLE.from;
      buckets.forEach((b, i) => {
        const s = CABLE.from + ((t * 5 + (i * long) / buckets.length) % long);
        b.position.copy(cableAt(s));
        const under = you !== null && Math.abs(s - you) < 22;
        swing[i] = under ? 1 : swing[i] * Math.exp(-dt * 0.45);
        b.rotation.z = 0.07 * Math.sin(t * 1.1 + i * 2) + 0.34 * swing[i] * Math.sin(t * 2.3 + i);
        b.rotation.x = 0.05 * Math.sin(t * 0.8 + i) + 0.42 * swing[i] * Math.sin(t * 2.1);
      });
      spin.rotation.x = t * 0.35;
    },
  };
  view.update(0);
  return view;
}
