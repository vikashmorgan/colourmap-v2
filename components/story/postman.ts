/**
 * The postman (docs/specs/drive-story.md, "The toll road"): one of the small robots, on one little
 * wheel, with a peaked cap, a leather bag and eleven letters. They broke his wheel. He lies in the road
 * and calls; saved, he goes on, on a wheel that is not quite round.
 *
 *   const p = buildPostman(env, fine);
 *   scene.add(p.group);             // he lies at 0, 0, 0, his head to +x, his face to +z
 *   p.update(t, 'calls');           // once a frame
 */

import * as THREE from 'three';
import { letGo } from '@/components/dali/solids';
import { join, mesh } from '@/components/pirates/paint';
import { bar, bolts, pipe, ring, type Site, turned } from '@/components/robots/kit';
import { smallSite } from '@/components/small-robots/paint';
import { smallRobot } from '@/components/small-robots/robot';
import { V } from '@/components/small-robots/shapes';
import type { P3 } from '@/lib/art/small-gaits';
import type { SmallBuild } from '@/lib/art/small-robots';

/** Faded post-office blue over rust. */
const BUILD: SmallBuild = {
  head: 'drum',
  hat: 'none',
  body: 'can',
  arms: 'rods',
  legs: 'rods',
  feet: 'domes',
  pack: 'none',
  wear: 'worn',
  light: 'amber',
  walk: 'waddle',
  main: '#4f6a78',
  second: '#c9b48a',
};
export const POSTMAN_SIZE = 1.35;
/** His wheel (m, before that), and how high its middle is. */
const WHEEL = 0.15;
const LEATHER = '#5c3018';
const PAPER = '#e9dcbd';
const BRASS = '#c4a060';

/** Calls: lies and waves. Sorry: looks away, a hand over his face. Small: nobody looks at him.
 * Asks: looks up at you. Rolls: up again, on his way. Off: no light in him. */
export type PostMood = 'calls' | 'sorry' | 'small' | 'asks' | 'rolls' | 'off';

/** How far he has fallen over, how high his middle lies then, and where his hands are on the sand
 * (ahead of him +z, his head to +x). */
const LIES: Record<Exclude<PostMood, 'rolls'>, { tip: number; hands: [P3, P3]; nod: number }> = {
  calls: {
    tip: 0.98,
    hands: [
      [0.5, 0.04, 0.2],
      [0.42, 0.72, 0.34],
    ],
    nod: -0.25,
  },
  sorry: {
    tip: 1.12,
    hands: [
      [0.5, 0.04, 0.2],
      [0.56, 0.42, 0.24],
    ],
    nod: 0.5,
  },
  small: {
    tip: 1.2,
    hands: [
      [0.44, 0.04, 0.22],
      [0.3, 0.2, 0.26],
    ],
    nod: 0.35,
  },
  asks: {
    tip: 0.86,
    hands: [
      [0.46, 0.04, 0.16],
      [0.3, 0.3, 0.24],
    ],
    nod: -0.3,
  },
  off: {
    tip: 1.42,
    hands: [
      [0.62, 0.05, 0.2],
      [0.34, 0.05, 0.36],
    ],
    nod: 0.6,
  },
};

/** A wheel with spokes, its middle at 0 and its axle along x. `broken`: bent, and half its spokes gone. */
function wheel(s: Site, broken: boolean): THREE.Group {
  const g = new THREE.Group();
  const { p, t } = s;
  const iron = p.worn(t.trim);
  const o = new THREE.Group();
  o.rotation.y = Math.PI / 2;
  g.add(o);
  const at = (a: number, r: number) => {
    // Folded over one side: a boot has stood on it.
    const fold = broken ? Math.max(0, Math.sin(a - 0.4)) : 0;
    return V(Math.cos(a) * r * (1 - 0.3 * fold), Math.sin(a) * r * (1 - 0.34 * fold), 0.075 * fold);
  };
  const round = (r: number, thick: number, m: THREE.Material) =>
    pipe(
      s,
      o,
      Array.from({ length: 22 }, (_, i) => at((i / 22) * Math.PI * 2, r)),
      thick,
      m,
      true,
    );
  round(WHEEL - 0.018, 0.018, p.pad('#2b211b'));
  round(WHEEL - 0.036, 0.006, iron);
  for (let i = 0; i < 12; i++) {
    if (broken && [2, 3, 5, 8].includes(i)) continue;
    const a = (i / 12) * Math.PI * 2;
    pipe(s, o, [V(0, 0, i % 2 ? 0.014 : -0.014), at(a, WHEEL - 0.038)], 0.0022, iron);
  }
  bar(s, o, 0.02, -0.022, 0.022, p.worn(t.second, true), 18);
  return join(g);
}

/** What holds the wheel under him: a fork, a spring, a mudguard with the last of the paint. */
function fork(s: Site): THREE.Group {
  const g = new THREE.Group();
  const { p, t } = s;
  const iron = p.worn(t.trim);
  for (const x of [-1, 1]) {
    pipe(s, g, [V(x * 0.04, 0.2, 0), V(x * 0.046, 0.1, 0), V(x * 0.04, 0, 0)], 0.009, iron);
    const nut = new THREE.Group();
    nut.rotation.y = Math.PI / 2;
    g.add(nut);
    bar(s, nut, 0.015, x * 0.04 - 0.008, x * 0.04 + 0.008, iron, 6);
  }
  const post = new THREE.Group();
  post.rotation.x = -Math.PI / 2;
  g.add(post);
  bar(s, post, 0.05, 0.178, 0.206, iron, 24);
  bar(s, post, 0.026, 0.2, 0.25, p.worn(t.plate, true), 18);
  // Bent sheet over the back half of the wheel.
  const guard = new THREE.CylinderGeometry(
    WHEEL + 0.014,
    WHEEL + 0.014,
    0.062,
    p.n(26),
    1,
    true,
    Math.PI * 0.72,
    Math.PI * 0.86,
  );
  guard.rotateZ(Math.PI / 2);
  mesh(guard, p.worn(t.plate, true), g);
  return join(g);
}

/** His cap: a band, a wide flat crown, a short peak, and the brass horn of the post. */
function cap(s: Site, r: number): THREE.Group {
  const g = new THREE.Group();
  const { p } = s;
  const cloth = p.pad('#3c4f5c');
  const o = new THREE.Group();
  o.rotation.x = -Math.PI / 2;
  g.add(o);
  turned(
    s,
    o,
    [
      [r * 1.0, -0.006],
      [r * 1.02, 0.034],
      [r * 1.26, 0.062],
      [r * 1.27, 0.07],
      [r * 1.1, 0.08],
      [0, 0.084],
    ],
    cloth,
  );
  ring(s, o, r * 1.015, 0.006, 0.012, p.pad(LEATHER));
  ring(s, o, r * 1.265, 0.0045, 0.066, p.pad('#8c3a24'));
  // The peak: a bent leaf of black leather.
  const leaf = new THREE.CylinderGeometry(r * 1.02, r * 1.62, 0.03, p.n(24), 1, true, -0.85, 1.7);
  const peak = mesh(leaf, p.pad('#2b211b'), g);
  peak.position.y = -0.006;
  const horn = new THREE.Group();
  horn.position.set(0, 0.036, r * 1.12);
  horn.rotation.x = -0.35;
  g.add(horn);
  const brass = p.metal(BRASS, 0.9, 0.35);
  ring(s, horn, 0.012, 0.0032, 0, brass);
  pipe(s, horn, [V(0.01, -0.006, 0), V(0.02, -0.012, 0), V(0.03, -0.012, 0)], 0.0042, brass);
  g.rotation.z = -0.1;
  return join(g);
}

/** A letter lies flat: its front up, a red stamp, a line or two of somebody's hand. */
function letter(s: Site, i: number): THREE.Group {
  const g = new THREE.Group();
  const { p } = s;
  const [w, d] = [0.12 + 0.012 * (i % 3), 0.078];
  mesh(new THREE.BoxGeometry(w, 0.004, d), p.metal(PAPER, 0, 0.92), g);
  const dab = (x: number, z: number, a: number, b: number, c: string) => {
    const o = mesh(new THREE.BoxGeometry(a, 0.0012, b), p.metal(c, 0, 0.9), g);
    o.position.set(x, 0.0026, z);
  };
  dab(w / 2 - 0.017, -d / 2 + 0.017, 0.02, 0.022, i % 2 ? '#a8432c' : '#5c7a70');
  dab(-0.012, 0.006, 0.06, 0.0025, LEATHER);
  dab(-0.02, 0.016, 0.044, 0.0025, LEATHER);
  return g;
}

/** Eleven letters: three still in the bag, the others where the wind put them. */
export const LETTERS = 11;
const IN_BAG = 3;

function bag(s: Site): THREE.Group {
  const g = new THREE.Group();
  const { p } = s;
  const hide = p.pad(LEATHER);
  const pale = p.pad('#7a4526');
  const box = (w: number, h: number, d: number, at: P3, m: THREE.Material, tilt = 0) => {
    const o = mesh(new THREE.BoxGeometry(w, h, d), m, g);
    o.position.set(...at);
    o.rotation.x = tilt;
    return o;
  };
  box(0.19, 0.14, 0.055, [0, 0, 0], hide);
  box(0.2, 0.075, 0.008, [0, 0.036, 0.034], pale, 0.08);
  box(0.03, 0.05, 0.006, [0, 0.004, 0.041], hide);
  box(0.018, 0.014, 0.008, [0, -0.012, 0.043], p.metal(BRASS, 0.9, 0.35));
  for (let i = 0; i < IN_BAG; i++) {
    const l = letter(s, i);
    l.position.set(-0.03 + 0.03 * i, 0.075 + 0.012 * i, -0.012 + 0.01 * i);
    l.rotation.set(Math.PI / 2, 0, -0.16 + 0.17 * i, 'ZXY');
    g.add(l);
  }
  return join(g);
}

export interface PostmanView {
  group: THREE.Group;
  /** `dt` 0 puts him there at once. `speed`: how fast he rolls (m/s). */
  update(t: number, mood: PostMood, dt?: number, speed?: number): void;
  /** The middle of his head, in the world. */
  head(): THREE.Vector3;
  readonly letters: THREE.Object3D[];
  dispose(): void;
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export function buildPostman(env: THREE.Texture | null, fine = true): PostmanView {
  const group = new THREE.Group();
  group.name = 'postman';
  const all = new THREE.Group();
  all.scale.setScalar(POSTMAN_SIZE);
  group.add(all);
  const s: Site = { ...smallSite(BUILD, env, fine), g: all };

  const man = smallRobot(BUILD, env, fine);
  for (const g of man.pieces.legs.flat()) g.visible = false;
  // What tips over: him, the fork he stands on, and a wheel while he has one.
  const tips = new THREE.Group();
  tips.add(man.group);
  all.add(tips);

  const { head, body } = man.pieces;
  const under = fork(s);
  under.position.set(0, WHEEL - man.pose.hips[1], 0);
  body.add(under);
  bolts(s, under, 6, 0.036, 0.0, 0.004, s.p.worn(s.t.trim));
  const mended = wheel(s, false);
  // Not quite round any more, and a little to one side.
  mended.scale.set(1, 1, 0.94);
  mended.rotation.z = 0.07;
  mended.rotation.order = 'ZYX';
  under.add(mended);

  head.updateMatrixWorld(true);
  const inHead = head.matrixWorld.clone().invert();
  const size = new THREE.Box3().setFromObject(head, true).applyMatrix4(inHead);
  const hat = cap(s, Math.min(0.13, (size.max.x - size.min.x) * 0.34));
  hat.position.set(0, size.max.y - 0.05, 0);
  head.add(hat);

  const satchel = bag(s);
  satchel.position.set(-0.2, 0.0, 0.03);
  satchel.rotation.set(0, -1.25, 0.08);
  body.add(satchel);
  const strap = pipe(
    s,
    body,
    [
      V(-0.19, 0.07, 0.03),
      V(-0.09, 0.15, 0.15),
      V(0.06, 0.24, 0.13),
      V(0.12, 0.29, 0.0),
      V(0.05, 0.23, -0.14),
      V(-0.1, 0.13, -0.15),
      V(-0.19, 0.07, -0.02),
    ],
    0.0055,
    s.p.pad(LEATHER),
    true,
  );
  strap.name = 'strap';

  // What they left of his wheel, by his side; and what has blown out of the bag.
  const wreck = wheel(s, true);
  wreck.rotation.set(0.1, 0.5, Math.PI / 2 - 0.16);
  wreck.position.set(-0.42, 0.035, 0.36);
  all.add(wreck);
  const letters: THREE.Object3D[] = [];
  for (let i = 0; i < LETTERS - IN_BAG; i++) {
    const l = letter(s, i);
    const a = 0.5 + i * 2.4;
    const far = 0.42 + 0.13 * i;
    l.position.set(Math.cos(a) * far, 0.012 + 0.004 * (i % 3), 0.14 + Math.sin(a) * far * 0.8);
    l.rotation.set(0.1 * Math.sin(i * 5), i * 1.7, 0.12 * Math.cos(i * 3), 'YXZ');
    all.add(l);
    letters.push(l);
  }

  const now = { tip: LIES.calls.tip, nod: LIES.calls.nod, hands: LIES.calls.hands.flat() };
  let rolled = 0;
  const eye = V(0, 0, 0);
  const lamps: THREE.MeshBasicMaterial[] = [];
  const lit: THREE.Color[] = [];
  head.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshBasicMaterial)) return;
    if (lamps.includes(o.material)) return;
    lamps.push(o.material);
    lit.push(o.material.color.clone());
  });

  return {
    group,
    letters,
    update(t, mood, dt = 0, speed = 0) {
      const k = dt > 0 ? 1 - Math.exp(-5 * dt) : 1;
      const rolls = mood === 'rolls';
      const to = rolls
        ? { tip: 0, nod: 0, hands: [0.24, 0.42, 0.06, -0.24, 0.42, 0.06] }
        : { ...LIES[mood], hands: LIES[mood].hands.flat() };
      now.tip = mix(now.tip, to.tip, k);
      now.nod = mix(now.nod, to.nod, k);
      now.hands = now.hands.map((v, i) => mix(v, to.hands[i], k));
      const hands = [...now.hands];
      if (mood === 'calls') {
        hands[3] += 0.09 * Math.sin(t * 3.1);
        hands[4] += 0.05 * Math.sin(t * 6.2);
      }
      wreck.visible = !rolls;
      mended.visible = rolls;
      for (const l of letters) l.visible = !rolls;
      rolled += speed * dt;
      mended.rotation.x = rolled / (WHEEL * POSTMAN_SIZE);
      // On one wheel nobody stands quite still.
      const sway = rolls ? 0.05 * Math.sin(t * 2.3) : 0.015 * Math.sin(t * 1.7);
      tips.rotation.set(rolls ? 0.03 + Math.min(0.16, speed * 0.04) : 0, 0, -now.tip + sway);
      const flat = Math.sin(now.tip);
      // The end of his mudguard rests on the sand; flat out, his side does.
      tips.position.set(-0.36 * flat, 0.6 * Math.max(0, flat - 0.75), 0);
      tips.updateMatrix();
      const back = tips.matrix.clone().invert();
      const hold = [0, 3].map((i) => {
        const v = V(hands[i], hands[i + 1], hands[i + 2]);
        // Standing, his hands are his own; lying, they are on the sand.
        return v.applyMatrix4(back).toArray() as P3;
      }) as [P3, P3];
      man.show({ phase: 0, speed: 0, go: 0, t: mood === 'off' ? 0 : t }, undefined, hold);
      head.rotation.x += now.nod;
      if (mood === 'sorry') head.rotation.y += 0.15;
      // The light in his glasses: it goes unsteady when he is afraid, and out.
      const glow = mood === 'off' ? 0.04 : mood === 'sorry' ? 0.75 + 0.25 * Math.sin(t * 23) : 1;
      lamps.forEach((m, i) => {
        m.color.copy(lit[i]).multiplyScalar(glow);
      });
    },
    head() {
      head.updateWorldMatrix(true, false);
      return head.localToWorld(eye.set(0, 0.1, 0)).clone();
    },
    dispose() {
      letGo(group);
    },
  };
}
