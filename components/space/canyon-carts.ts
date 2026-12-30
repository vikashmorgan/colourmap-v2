/**
 * The carts that robots push over the canyon's way (docs/specs/drive-canyon-race.md, "Carts in the
 * way"): a mine cart, a hand cart on two great wheels, a wheelbarrow, heaped with ore. Who pushes them
 * is drawn with everybody else in the canyon (canyon-crowd.ts); where they are and what they do is
 * lib/art/space-canyon-carts.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import {
  atPush,
  type CartKind,
  PUSHERS,
  type Pusher,
  type PusherNow,
  pusherAt,
  stepPusher,
} from '@/lib/art/space-canyon-carts';
import { canyonProfile, onCanyon } from '@/lib/art/space-canyon-land';
import { DYES, GROWN, lightAt, type Person } from './canyon-crowd';
import { V } from './canyon-mine';
import { many } from './canyon-miners';
import type { Forge, Tone } from './copper';
import { chance } from './mars-land';

/** How far off the carts are still drawn, and moved (m). */
export const SHOWN = 520;
/** Stouter than whoever only watches: you see him from the saddle. */
const BIGGER = 1.25;
const SIZE = GROWN * BIGGER;
/** How far he leans into his cart, and more when he runs (radians). */
const LEANS = { push: 0.1, run: 0.2 };
/** Where his hands are, in metres of the robot pack. */
const GRIP = { x: 0.3, y: 0.98, z: 0.54 };

/** Rusted iron, old planks, soot. */
const RUSTY: Record<Tone, string> = {
  sand: '#8b6f50',
  copper: '#5b4030',
  burnt: '#5a4230',
  iron: '#2c2623',
};

/** The crystals of the yellow hall. */
const GOLD = new THREE.Color('#c98a1c');
const PALE = new THREE.Color('#ffd876');

/** Where the wheels of each stand, and how big they are, in metres of the robot pack. */
const WHEELS: Record<CartKind, { at: [number, number, number][]; r: number; thick: number }> = {
  tub: {
    r: 0.25,
    thick: 1.1,
    at: [
      [-0.6, 0.25, 1.35],
      [0.6, 0.25, 1.35],
      [-0.6, 0.25, 2.35],
      [0.6, 0.25, 2.35],
    ],
  },
  hand: {
    r: 0.78,
    thick: 0.8,
    at: [
      [-0.84, 0.78, 1.95],
      [0.84, 0.78, 1.95],
    ],
  },
  barrow: { r: 0.34, thick: 1, at: [[0, 0.34, 2.2]] },
};

/** A broken lump of rock, or of ore that still shines. */
function lump(f: Forge, at: THREE.Vector3, r: number, paint: Tone, turn: THREE.Euler) {
  const g = new THREE.DodecahedronGeometry(r, 0);
  g.scale(1, 0.78, 1.15);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(turn).setPosition(at));
  f.add(g, paint);
}

/** What they carry: a heap of rock, and crystals from the yellow hall sticking out of it. */
function heap(f: Forge, y: number, z: number, wide: number, long: number, seed: number) {
  const r = chance(seed);
  const spin = () => new THREE.Euler(r() * 6, r() * 6, r() * 6);
  const tones: Tone[] = ['burnt', 'iron', 'sand', 'iron', 'burnt', 'copper'];
  for (let i = 0; i < 26; i++) {
    const [x, d] = [r() * 2 - 1, r() * 2 - 1];
    // Highest in the middle.
    const up = 0.3 * (1 - x * x) * (1 - d * d);
    const big = 0.1 + 0.09 * r();
    lump(f, V(x * wide, y + up * (0.5 + 0.5 * r()), z + d * long), big, tones[i % 6], spin());
  }
  for (let i = 0; i < 5; i++) {
    const [x, d] = [(r() * 2 - 1) * 0.6, (r() * 2 - 1) * 0.6];
    const h = 0.26 + 0.2 * r();
    const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(d * 1.1, 0, -x * 1.3));
    const g = new THREE.OctahedronGeometry(0.075, 0);
    g.scale(1, (h / 0.075) * 0.6, 1);
    const own = new Float32Array(g.attributes.position.count * 3);
    // Paler to its tip, as those on the walls are.
    for (let k = 0; k < own.length / 3; k++)
      GOLD.clone()
        .lerp(PALE, Math.max(0, g.attributes.position.getY(k) / h))
        .toArray(own, k * 3);
    f.at(x * wide, y + 0.26, z + d * long, lean, () => f.add(g, 'sand', own));
  }
}

/** Heads of rivets along a line. */
function rivets(f: Forge, a: THREE.Vector3, b: THREE.Vector3, n: number) {
  for (let i = 0; i < n; i++) {
    const p = a.clone().lerp(b, n === 1 ? 0.5 : i / (n - 1));
    f.box([0.045, 0.045, 0.045], [p.x, p.y - 0.022, p.z], 'iron');
  }
}

/** Planks side by side, from `z0` to `z1`, standing on `y`. */
function planks(f: Forge, x: number, [z0, z1]: [number, number], y: number, n: number) {
  for (let i = 0; i < n; i++)
    f.box([0.05, 0.13, z1 - z0], [x, y + i * 0.145, (z0 + z1) / 2], i % 2 ? 'burnt' : 'sand');
}

function tub(f: Forge) {
  // The frame, its buffers, the axles.
  for (const x of [-0.4, 0.4]) f.box([0.1, 0.13, 1.9], [x, 0.36, 1.85], 'iron');
  for (const z of [0.95, 2.75]) f.box([1.0, 0.13, 0.12], [0, 0.36, z], 'burnt');
  for (const z of [1.35, 2.35]) f.bar(V(-0.62, 0.25, z), V(0.62, 0.25, z), 0.08, 'iron', 6);
  // The tub, wider at its rim, held by three bands.
  f.box([0.92, 0.72, 1.36], [0, 0.48, 1.85], 'copper', { taper: 1.3, plate: 2 });
  for (const z of [-0.42, 0, 0.42])
    for (const k of [-1, 1]) {
      const [low, high] = [V(k * 0.48, 0.5, 1.85 + z), V(k * 0.63, 1.2, 1.85 + z * 1.3)];
      f.bar(low, high, 0.07, 'iron');
      rivets(f, low.clone().add(V(k * 0.05, 0.1, 0)), high.clone().add(V(k * 0.05, -0.1, 0)), 4);
    }
  for (const k of [-1, 1]) {
    f.bar(V(k * 0.63, 1.2, 0.95), V(k * 0.63, 1.2, 2.75), 0.1, 'iron');
    f.bar(V(-0.63, 1.2, 1.85 + k * 0.9), V(0.63, 1.2, 1.85 + k * 0.9), 0.1, 'iron');
    // Its handle.
    f.bar(V(k * GRIP.x, 0.72, 1.12), V(k * GRIP.x, GRIP.y, GRIP.z), 0.06, 'iron', 6);
  }
  f.bar(V(-0.42, GRIP.y, GRIP.z), V(0.42, GRIP.y, GRIP.z), 0.06, 'burnt', 6);
  heap(f, 1.16, 1.85, 0.5, 0.74, 11);
  // A lantern hangs at its front.
  f.bar(V(0.3, 1.2, 2.76), V(0.3, 1.36, 2.98), 0.04, 'iron');
  f.shaft([0.09, 0.09, 0.03], [0.3, 1.27, 2.98], 'iron', { seg: 10 });
  f.shaft([0.06, 0.07, 0.17], [0.3, 1.1, 2.98], 'neon', { seg: 10 });
  f.shaft([0.09, 0.09, 0.03], [0.3, 1.07, 2.98], 'iron', { seg: 10 });
}

function hand(f: Forge) {
  f.bar(V(-0.86, 0.78, 1.95), V(0.86, 0.78, 1.95), 0.1, 'iron', 6);
  for (let i = 0; i < 7; i++)
    f.box([0.15, 0.05, 1.9], [-0.51 + i * 0.17, 0.86, 1.95], i % 2 ? 'burnt' : 'sand');
  for (const k of [-1, 1]) {
    planks(f, k * 0.62, [1.0, 2.9], 0.92, 2);
    for (const z of [1.1, 1.95, 2.8]) f.box([0.08, 0.42, 0.08], [k * 0.67, 0.84, z], 'burnt');
    // The two long shafts he holds.
    f.bar(V(k * 0.46, 0.83, 2.8), V(k * 0.42, 0.86, 1.05), 0.09, 'burnt');
    f.bar(V(k * 0.42, 0.86, 1.05), V(k * GRIP.x, GRIP.y, GRIP.z - 0.1), 0.07, 'burnt', 6);
    // A prop, so it stands by itself.
    f.bar(V(k * 0.42, 0.84, 1.15), V(k * 0.42, 0.28, 1.05), 0.06, 'iron');
  }
  for (const y of [0.92, 1.065]) f.box([1.24, 0.13, 0.05], [0, y, 2.9], 'sand');
  heap(f, 1.06, 1.95, 0.5, 0.8, 23);
}

function barrow(f: Forge) {
  f.box([0.56, 0.4, 0.84], [0, 0.54, 1.5], 'copper', { taper: 1.45, plate: 1.6 });
  for (const k of [-1, 1]) {
    f.bar(V(k * 0.41, 0.95, 0.9), V(k * 0.41, 0.95, 2.1), 0.06, 'iron', 6);
    f.bar(V(-0.41, 0.95, 1.5 + k * 0.6), V(0.41, 0.95, 1.5 + k * 0.6), 0.06, 'iron', 6);
    // From the grip along the tray to the axle.
    f.bar(V(k * GRIP.x, GRIP.y, GRIP.z - 0.1), V(k * 0.28, 0.56, 1.2), 0.07, 'burnt', 6);
    f.bar(V(k * 0.28, 0.56, 1.2), V(k * 0.12, 0.34, 2.2), 0.07, 'burnt', 6);
    f.bar(V(k * 0.28, 0.6, 1.25), V(k * 0.34, 0.12, 1.15), 0.055, 'iron');
    rivets(f, V(k * 0.4, 0.86, 1.1), V(k * 0.4, 0.86, 1.9), 5);
  }
  heap(f, 0.92, 1.5, 0.3, 0.46, 37);
}
const BUILDS: Record<CartKind, (f: Forge) => void> = { tub, hand, barrow };
const KINDS = Object.keys(BUILDS) as CartKind[];

/** A spoked wheel one metre in radius, its axle across. */
function wheel(f: Forge) {
  const n = 20;
  const at = (i: number, r: number) => {
    const a = (i / n) * Math.PI * 2;
    return V(0, Math.sin(a) * r, Math.cos(a) * r);
  };
  for (let i = 0; i < n; i++) {
    f.bar(at(i, 0.95), at(i + 1.08, 0.95), 0.1, 'iron');
    f.bar(at(i, 0.86), at(i + 1.08, 0.86), 0.11, 'burnt');
    if (i % 2 === 0) f.bar(at(i, 0.1), at(i, 0.84), 0.085, 'sand');
  }
  f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2), () => {
    f.shaft([0.17, 0.17, 0.26], [0, -0.13, 0], 'burnt', { seg: 12 });
    f.shaft([0.09, 0.09, 0.36], [0, -0.18, 0], 'iron', { seg: 10 });
  });
}

/** Drawn as often as wanted this frame: `put` one, then `end`. */
class Lot {
  private n = 0;
  constructor(readonly meshes: THREE.InstancedMesh[]) {}
  put(m: THREE.Matrix4) {
    for (const k of this.meshes) k.setMatrixAt(this.n, m);
    this.n++;
  }
  end() {
    for (const k of this.meshes) {
      k.count = this.n;
      k.visible = this.n > 0;
      k.instanceMatrix.needsUpdate = true;
    }
    this.n = 0;
  }
}

export interface CartsView {
  /** The carts. */
  group: THREE.Group;
  /** Who pushes them, for the canyon's crowd to draw. */
  people: Person[];
  now: PusherNow[];
  /** `you`: how far along the loop and beside its middle you race, or null; `at`: where the camera is. */
  update(dt: number, you: { s: number; off: number } | null, at: number): void;
}

const pushing = (p: Pusher, i: number): Person => ({
  name: i % 2 ? 'carter' : 'hauler',
  mood: 'push',
  also: ['wave'],
  at: [0, 0, 0],
  yaw: 0,
  size: [BIGGER, BIGGER],
  lit: [0, 0, 0],
  beat: p.beat,
  lively: -1,
  dye: DYES[i % DYES.length],
});

export function cartsView(): CartsView {
  const group = new THREE.Group();
  group.name = 'carts';
  group.position.y = MARS_GROUND;
  const lot = (build: (f: Forge) => void, n: number) => {
    const l = new Lot(many(build, n, RUSTY));
    group.add(...l.meshes);
    return l;
  };
  const carts = new Map(
    KINDS.map((k) => [k, lot(BUILDS[k], PUSHERS.filter((p) => p.kind === k).length)]),
  );
  const wheels = lot(
    wheel,
    PUSHERS.reduce((n, p) => n + WHEELS[p.kind].at.length, 0),
  );
  const now = PUSHERS.map(atPush);
  const people = PUSHERS.map(pushing);

  const [root, m] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const [x, y, z] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  const turn = new THREE.Euler();
  const size = V(SIZE, SIZE, SIZE);
  const big = V(1, 1, 1);

  /** On the ground as it slopes there: his cart climbs the bank before him. */
  const stand = (at: [number, number, number], yaw: number) => {
    const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
    const floor = (ahead: number, left: number) => {
      const c = onCanyon(at[0] + fx * ahead + fz * left, at[2] + fz * ahead - fx * left);
      return canyonProfile(c.s, c.off);
    };
    z.set(fx * 2.4, floor(2.4, 0) - at[1], fz * 2.4).normalize();
    x.set(fz * 2, floor(0, 1) - floor(0, -1), -fx * 2).normalize();
    y.crossVectors(z, x).normalize();
    x.crossVectors(y, z);
    root.makeBasis(x, y, z);
    turn.setFromRotationMatrix(root, 'YXZ');
    root.scale(size).setPosition(at[0], at[1], at[2]);
  };

  const place = (p: Pusher, n: PusherNow, who: Person) => {
    const at = pusherAt(p, n);
    const runs = n.does === 'runs';
    // Out of the way he lets go, throws both arms up and waves you on.
    const waits = n.does === 'waits';
    stand(at, n.yaw);
    who.at = at;
    who.yaw = turn.y;
    who.tilt = [turn.x + (waits ? 0 : runs ? LEANS.run : LEANS.push), turn.z];
    who.mood = waits ? 'wave' : 'push';
    who.lively = waits ? 1 : runs ? -1.5 : -0.75;
    const { at: spots, r, thick } = WHEELS[p.kind];
    // It rattles as he runs.
    const shake = runs ? 0.04 * Math.sin(n.rolled * 2.3 + p.beat * 9) : 0;
    carts.get(p.kind)?.put(m.makeRotationZ(shake).premultiply(root));
    for (const [wx, wy, wz] of spots) {
      m.makeRotationX(n.rolled / (r * SIZE)).scale(big.set(thick * 0.7, r, r));
      wheels.put(m.setPosition(wx, wy, wz).premultiply(root));
    }
  };

  let next = 0;
  const view: CartsView = {
    group,
    people,
    now,
    update(dt, you, at) {
      PUSHERS.forEach((p, i) => {
        if (Math.abs(p.s - at) > SHOWN) return;
        stepPusher(p, now[i], you && { ahead: p.s - you.s, off: you.off }, dt);
        place(p, now[i], people[i]);
      });
      for (const l of [...carts.values(), wheels]) l.end();
      // The light where they stand changes slowly: one of them each frame.
      next = (next + 1) % people.length;
      people[next].lit = lightAt(...people[next].at);
    },
  };
  PUSHERS.forEach((p, i) => {
    place(p, now[i], people[i]);
    people[i].lit = lightAt(...people[i].at);
  });
  view.update(0, null, PUSHERS[0].s);
  return view;
}
