/**
 * Dalí (docs/specs/drive-dali.md): tall and thin, in a plum velvet coat lined with gold, walking on
 * his fencing sword like a cane. +z is the way he faces and his feet are at 0 (m).
 */

import * as THREE from 'three';
import { bakeStill } from '@/components/space/bake';
import { footAt } from '@/lib/art/dali-stroll';
import { daliCloth } from './cloth';
import { fist, flatHand } from './hands';
import { daliHead } from './head';
import {
  egg,
  Hose,
  joint,
  letGo,
  lock,
  melt,
  type P3,
  rod,
  type Solid,
  sheet,
  skinOf,
  smooth,
  V,
} from './solids';
import { daliSword, SWORD } from './sword';

export interface DaliPose {
  /** How many whole cycles he has walked, and how much he is walking (0 stands, 1 walks). */
  phase: number;
  walk: number;
  /** Where the sword's handle and point are, when it is not his cane. */
  sword?: { hand: P3; tip: P3 };
  /** Which way his head turns (aside, down, tilted; radians), and how shut his eyes are. */
  look?: P3;
  blink?: number;
  /** Seated: where his hips and feet are, and where each hand lies and which way it turns. */
  sit?: { hip: P3; feet: [P3, P3]; hands: [[P3, P3], [P3, P3]] };
  /** How far his feet stand apart when he is still, 0 to about 1.5. */
  apart?: number;
  /** How far he is up in the saddle, 0 to 1: astride, his coat laid over the back he sits on. */
  up?: number;
}

/** Astride: where his feet hang, and how round the back under him is (half its width). */
const ASTRIDE = { foot: [0.62, 0.4, 0.2] as P3, back: 0.5, seat: 0.9 };

export interface DaliView {
  group: THREE.Group;
  /** Where his left hand holds the lead, in the group's own space, after an update. */
  hand: THREE.Vector3;
  update(t: number, pose: DaliPose): void;
  dispose(): void;
}

/** His body's outline: how wide (half) at each height. */
const BODY: [number, number][] = [
  [0.158, 0.98],
  [0.15, 1.1],
  [0.158, 1.22],
  [0.182, 1.38],
  [0.2, 1.52],
  [0.196, 1.62],
  [0.16, 1.69],
  [0.092, 1.735],
  [0.068, 1.775],
];
const DEEP = 0.7;
/** Where the coat closes with its one button, and where its skirts begin. */
const BUTTON = 1.17;
const WAIST = 1.04;
const TALL = 80;

const outline = new THREE.SplineCurve(BODY.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(
  TALL,
);
function wide(y: number): number {
  const i = outline.findIndex((p) => p.y >= y);
  if (i < 0) return outline[TALL].x;
  if (i === 0) return outline[0].x;
  const [a, b] = [outline[i - 1], outline[i]];
  return a.x + ((b.x - a.x) * (y - a.y)) / Math.max(1e-6, b.y - a.y);
}
/** On his body, `a` round from the front, `off` over it. */
function on(a: number, y: number, off = 0): THREE.Vector3 {
  const r = wide(y) + off;
  const shoulders = 1 + 0.32 * smooth(1.42, 1.62, y) * (1 - smooth(1.66, 1.74, y));
  const z = Math.cos(a) * r * DEEP + 0.008 * Math.sin((y - 1) * 4);
  return V(Math.sin(a) * r * shoulders, y, z);
}
/** How far round the coat stands open at this height. */
const gap = (y: number) =>
  y > BUTTON ? Math.min(0.62, 0.05 + (1.05 * (y - BUTTON)) / 0.56) : 0.05 + 2.2 * (BUTTON - y);

const range = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));

/** Cloth all the way round but for the opening, from one height to another. */
function wrap(open: (y: number) => number, off: number, low: number, high: number, fine: boolean) {
  const [rows, round] = fine ? [44, 72] : [20, 36];
  return sheet(
    range(rows + 1, (i) => {
      const y = low + ((high - low) * i) / rows;
      const a = open(y);
      return range(round + 1, (j) => on(a + ((Math.PI * 2 - 2 * a) * j) / round, y, off));
    }),
  );
}

/** A lapel, from the button to the collar: a broad fold with a notch in it. */
function lapel(side: number) {
  const top = 1.745;
  const ys = range(32, (i) => BUTTON + ((top - BUTTON) * i) / 31);
  return sheet(
    [0, 0.2, 0.5, 0.8, 1].map((u) =>
      ys.map((y0) => {
        const k = (y0 - BUTTON) / (top - BUTTON);
        const y = Math.min(y0, 1.73);
        const notch = k > 0.72 && k < 0.77 ? 0.5 : 1;
        const full = Math.sin((Math.min(1, k * 1.25) * Math.PI) / 2) * (k > 0.77 ? 0.72 : 1);
        const w = (0.012 + 0.098 * full) * notch;
        const lift = 0.017 + 0.017 * Math.sin(Math.min(1, u * 1.15) * Math.PI) * (0.4 + k);
        return on(side * (gap(Math.min(y0, 1.72)) + (u * w) / wide(y)), y, lift);
      }),
    ),
  );
}

/** A pointed black shoe with a cream spat over it. */
function shoe(fine: boolean) {
  const parts: [Solid, number][] = [
    [egg([0, 0.034, 0.2], [0.026, 0.024, 0.07]), 0.05],
    [egg([0, 0.052, -0.02], [0.043, 0.055, 0.062]), 0.05],
    [rod([0, 0.06, -0.01], [0, 0.13, -0.015], 0.042, 0.044), 0.04],
  ];
  const foot = egg([0, 0.042, 0.1], [0.047, 0.04, 0.115]);
  const spat = new THREE.Color('#efe2ca');
  const black = new THREE.Color('#0f0c0c');
  return skinOf(
    (x, y, z) => {
      let d = foot(x, y, z);
      for (const [f, k] of parts) d = melt(d, f(x, y, z), k);
      return Math.max(d, 0.004 - y);
    },
    [-0.07, -0.01, -0.1],
    [0.07, 0.18, 0.29],
    fine ? 0.0075 : 0.012,
    (_x, y, z) => (y > 0.062 + z * 0.12 && z < 0.1 ? spat : black),
  );
}

/** His coat, `u` of the way down it, as it lies over the back he rides: out from his waist, then round
 * that back and down its side, and longest behind him. */
function draped(dx: number, dz: number, waist: number, u: number): P3 {
  const { back, seat } = ASTRIDE;
  const along = waist + 0.62 * u * (1 + 0.45 * Math.max(0, -dz));
  const side = Math.abs(dx) * along;
  const a = Math.min(side / back, 1.35);
  const past = Math.max(0, side - 1.35 * back);
  const fall = back * (1 - Math.cos(a)) + past;
  const lies = seat + 0.055 - fall;
  const y = lies + (WAIST - lies) * (1 - smooth(0, 0.3, u));
  return [Math.sign(dx) * (back * Math.sin(a) + 0.05 * u), y, dz * along];
}

export function buildDali(env: THREE.Texture | null, fine = true): DaliView {
  const m = daliCloth(env);
  const group = new THREE.Group();
  const chest = new THREE.Group();
  group.add(chest);
  const add = (g: THREE.BufferGeometry, mat: THREE.Material, to: THREE.Object3D = chest) => {
    const o = new THREE.Mesh(g, mat);
    to.add(o);
    return o;
  };
  const bead = (r: number, at: THREE.Vector3, mat: THREE.Material = m.gold) => {
    const o = add(new THREE.SphereGeometry(r, 14, 10), mat);
    o.position.copy(at);
    return o;
  };

  // The gold waistcoat, the coat over it, the white shirt and the red silk at his neck.
  add(
    wrap(() => 0, -0.006, 0.99, 1.75, fine),
    m.vest,
  );
  add(wrap(gap, 0.014, WAIST - 0.005, 1.72, fine), m.velvet);
  const front = range(12, (i) => {
    const k = i / 11;
    return range(11, (j) => on((0.42 * k + 0.01) * (j / 5 - 1), 1.46 + 0.27 * k, 0.002));
  });
  add(sheet(front), m.shirt);
  const collar = add(new THREE.CylinderGeometry(0.076, 0.082, 0.085, 28, 1, true), m.shirt);
  collar.position.set(0, 1.775, -0.004);
  collar.rotation.x = 0.1;
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const line: P3[] = [
        [0, 1.728, 0.098],
        [s * (0.03 + i * 0.012), 1.752 - i * 0.022, 0.112],
        [s * (0.066 + 0.008 * i), 1.75 - i * 0.026, 0.098],
        [s * 0.094, 1.728 - i * 0.03, 0.078],
      ];
      add(lock(line, 0.017, 0.006, V(0, 1.7, 0), { tip: 0.3, fine }), m.scarf);
    }
  for (let i = -2; i <= 2; i++) {
    const line: P3[] = [
      [i * 0.006, 1.735, 0.1],
      [i * 0.014, 1.68, 0.135],
      [i * 0.019, 1.6, 0.155],
      [i * 0.017, 1.53 - 0.015 * Math.abs(i % 2), 0.15],
    ];
    add(lock(line, 0.017, 0.011, V(0, 1.6, 0), { tip: 0.5, fine }), m.scarf);
  }
  bead(0.013, V(0, 1.69, 0.155));
  bead(0.024, V(0, 1.735, 0.108), m.scarf);
  for (const s of [-1, 1]) add(lapel(s), m.satin);
  bead(0.014, on(0, BUTTON - 0.005, 0.024));
  for (let i = 0; i < 4; i++) bead(0.009, on(0, 1.24 + i * 0.06));
  const flower = on(0.8, 1.52, 0.05);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const petal = bead(0.011, flower.clone().add(V(Math.cos(a) * 0.017, Math.sin(a) * 0.017, 0)));
    petal.scale.set(1.5, 0.7, 0.6);
    petal.rotation.z = a;
  }
  const neck = new THREE.Group();
  neck.position.set(0, 1.79, 0.005);
  neck.userData.moving = true;
  chest.add(neck);
  bakeStill(chest);
  const head = daliHead(m, env, fine);
  head.group.scale.setScalar(0.168);
  head.group.position.set(0, 0.158, 0.02);
  neck.add(head.group);

  // The skirts of the coat: laid out again in every frame, over his legs.
  const [round, rows] = fine ? [72, 20] : [40, 10];
  const skirt = sheet(range(rows + 1, () => range(round + 1, () => V(0, 0, 0))));
  const hem = skirt.attributes.position as THREE.BufferAttribute;
  const skirts = [add(skirt, m.outside, group), add(skirt, m.lining, group)];

  /** Small folds round the tube at u, where a joint bends. */
  const folds = (u: number, a: number, at: number, k: number) =>
    k * Math.exp(-(((u - at) / 0.1) ** 2)) * Math.sin(u * 95 + Math.cos(a) * 1.6);
  const sleeve = (u: number, a: number) =>
    (0.071 - 0.026 * smooth(0, 0.5, u) + 0.014 * smooth(0.8, 1, u)) *
      (1 - 0.75 * smooth(0.03, 0, u)) +
    folds(u, a, 0.5, 0.0045);
  const trouser = (u: number, a: number) =>
    0.098 - 0.03 * smooth(0, 0.5, u) + 0.026 * smooth(0.62, 1, u) + folds(u, a, 0.5, 0.003);

  const shut = fist(fine);
  const flat = flatHand(fine);
  const arms = [-1, 1].map((s) => {
    const arm = new Hose(fine ? 40 : 16, fine ? 18 : 9, sleeve);
    const cuff = add(new THREE.CylinderGeometry(0.041, 0.047, 0.05, 20, 1, true), m.shirt, group);
    const band = add(new THREE.TorusGeometry(0.0465, 0.006, 6, 24), m.gold, group);
    const hand = add(shut, m.skin, group);
    hand.scale.set(-s * 1.22, 1.22, 1.22);
    const laid = add(flat, m.skin, group);
    laid.scale.set(-s * 1.25, 1.25, 1.25);
    return { s, arm, hand, laid, cuff, band, worn: [add(arm.geo, m.velvet, group), cuff, band] };
  });
  const sole = shoe(fine);
  const legs = [-1, 1].map((s) => {
    const leg = new Hose(fine ? 40 : 16, fine ? 20 : 10, trouser);
    add(leg.geo, m.trousers, group);
    return { s, leg, shoe: add(sole, m.painted, group) };
  });
  const sword = daliSword(m);
  group.add(sword);

  const up = V(0, 1, 0);
  const turn = new THREE.Quaternion();
  const basis = new THREE.Matrix4();
  const held = V(0, 0, 0);

  /** Out from his middle toward `a`, how far the skirts must go to clear his legs. */
  const overLegs = (bones: THREE.Vector3[][], y: number, dx: number, dz: number) => {
    let r = 0;
    for (const [hip, knee, ankle] of bones) {
      const [p, q] = y > knee.y ? [hip, knee] : [knee, ankle];
      const at = p.clone().lerp(q, (p.y - y) / Math.max(0.05, p.y - q.y));
      const across = at.x * dz - at.z * dx;
      r = Math.max(r, at.x * dx + at.z * dz + Math.sqrt(Math.max(0, 0.0132 - across * across)));
    }
    return r;
  };

  return {
    group,
    hand: held,
    update(t, o) {
      const ride = o.up ?? 0;
      const w = (o.sit ? 0 : o.walk) * (1 - ride);
      const cycle = o.phase * Math.PI * 2;
      const bob = o.sit
        ? 0
        : w * (0.022 * Math.cos(cycle * 2 + 0.5) - 0.03) +
          (1 - w) * (0.005 * Math.sin(t * 1.4) - 0.012);
      const sway = w * 0.0175 * Math.sin(cycle);
      const lean = o.sit ? 0 : 0.03;
      const hip = o.sit ? V(...o.sit.hip) : V(sway, 0.99 + bob, 0);
      chest.position.set(sway, bob, 0);
      chest.rotation.set(lean, w * 0.1 * Math.sin(cycle), -sway * 1.2);
      chest.updateMatrix();

      const apart = o.apart ?? 0;
      const bones = legs.map(({ s, leg, shoe }, i) => {
        const f = footAt(o.phase + (i ? 0 : 0.5));
        const still = V(s * (0.1 + 0.05 * apart), 0, s * (0.04 + 0.13 * apart));
        const at = o.sit ? V(...o.sit.feet[i]) : V(s * 0.085, f.y, f.z).lerp(still, 1 - w);
        const [fx, fy, fz] = ASTRIDE.foot;
        at.lerp(V(s * fx, fy, fz), ride);
        const heel = w * f.heel;
        shoe.position.copy(at);
        shoe.position.y += heel * 0.085;
        shoe.rotation.set(f.tilt * w, s * 0.16, 0);
        const top = V(hip.x + s * 0.085, hip.y - 0.02, hip.z);
        const ankle = at.clone().add(V(0, 0.1 + heel * 0.1, -0.02 + 0.03 * heel));
        const knee = joint(top, ankle, 0.46, 0.46, V(s * (0.1 + 0.9 * ride), 0.3 * ride, 1));
        leg.lay(
          [
            top,
            top.clone().lerp(knee, 0.55),
            knee.clone().lerp(top, 0.13),
            knee.clone().lerp(ankle, 0.13),
            knee.clone().lerp(ankle, 0.6),
            ankle,
          ],
          V(0, 0, 1),
        );
        return [top, knee, ankle];
      });

      for (const x of [...skirts, ...arms.flatMap((a) => [...a.worn, a.hand]), sword])
        x.visible = !o.sit;
      for (const [i, a] of arms.entries()) {
        a.laid.visible = !!o.sit;
        if (!o.sit) continue;
        a.laid.position.set(...o.sit.hands[i][0]);
        a.laid.rotation.set(...o.sit.hands[i][1]);
      }
      const look = o.look ?? [0, 0, 0];
      neck.rotation.set(look[1] - lean, look[0], look[2]);
      head.look(look[0] * 0.35, look[1] * 0.3, o.blink ?? 0);
      if (o.sit) return;

      // The skirts hang from his waist, go out over his legs, and trail behind him in the wind.
      const first = gap(WAIST);
      for (let j = 0; j <= rows; j++) {
        const u = j / rows;
        const y = WAIST - 0.57 * u;
        const open = first + (0.32 + 0.9 * ride) * u + 0.1 * w * u;
        for (let i = 0; i <= round; i++) {
          const a = open + ((Math.PI * 2 - 2 * open) * i) / round;
          const [dx, dz] = [Math.sin(a), Math.cos(a)];
          const waist = wide(WAIST) * Math.hypot(dx, DEEP * dz) + 0.0145;
          let r = waist + 0.15 * u ** 1.25;
          if (u > 0.08) {
            const over = overLegs(bones, y + bob, dx, dz);
            r = Math.max(r, over * smooth(0.02, 0.4, u));
          }
          r += u * u * 0.022 * Math.sin(a * 9 + 1) + u * 0.008 * Math.sin(a * 17);
          const back = Math.max(0, -dz);
          const flap = 0.03 * Math.sin(t * 5 + a * 2 + u * 3) * back * (w + 0.4);
          const blown = u * u * ((0.07 + 0.09 * w) * (1.2 * back + 0.25) + flap);
          let at: P3 = [
            dx * r + hip.x,
            y + bob + blown * 0.32,
            dz * r - blown + WAIST * lean * (1 - u * 0.6),
          ];
          if (ride > 0) {
            const over = draped(dx, dz, waist, u);
            at = [0, 1, 2].map((k) => at[k] + (over[k] - at[k]) * ride) as P3;
          }
          hem.setXYZ(j * (round + 1) + i, ...at);
        }
      }
      hem.needsUpdate = true;
      skirt.computeVertexNormals();
      skirt.computeBoundingSphere();

      // Walking, the sword's point is set down with his left foot and he goes past it.
      const c = footAt(o.phase + 0.04);
      const walked = V(-0.36, c.y * 1.6, c.z * 0.95 + 0.3);
      const tip = o.sword ? V(...o.sword.tip) : walked.lerp(V(-0.34, 0, 0.3), 1 - w);
      const grip = o.sword ? V(...o.sword.hand) : V(-0.33, 0, 0.24 + 0.12 * w * (tip.z - 0.3));
      if (!o.sword)
        grip.y = tip.y + Math.sqrt(SWORD ** 2 - (grip.x - tip.x) ** 2 - (grip.z - tip.z) ** 2);
      sword.position.copy(grip);
      held.set(0.42, 1.16 + 0.015 * Math.sin(cycle * 2) * w, 0.34);
      held.lerp(V(0.2, 1.2, 0.42), ride);

      for (const { s, arm, hand, cuff, band } of arms) {
        const at = s < 0 ? grip : held;
        const axis = s < 0 ? grip.clone().sub(tip).normalize() : V(0.25, 1, 0.1).normalize();
        const shoulder = V(s * 0.218, 1.625, -0.005).applyMatrix4(chest.matrix);
        const out = V(s * 0.75, -0.7, -0.55);
        const ahead = at.clone().sub(joint(shoulder, at, 0.33, 0.36, out));
        ahead.addScaledVector(axis, -ahead.dot(axis)).normalize();
        basis.makeBasis(V(0, 0, 0).crossVectors(axis, ahead), axis, ahead);
        turn.setFromRotationMatrix(basis);
        hand.position.copy(at);
        hand.quaternion.copy(turn);
        if (s < 0) sword.quaternion.copy(turn);
        const wrist = at.clone().addScaledVector(ahead, -0.098);
        const elbow = joint(shoulder, wrist, 0.315, 0.3, out);
        const down = wrist.clone().sub(elbow).normalize();
        const end = wrist.clone().addScaledVector(down, -0.018);
        arm.lay(
          [
            shoulder.clone().add(V(-s * 0.045, 0.012, 0)),
            shoulder.clone().lerp(elbow, 0.25),
            elbow.clone().lerp(shoulder, 0.16),
            elbow.clone().lerp(end, 0.16),
            elbow.clone().lerp(end, 0.6),
            end,
          ],
          V(0, 0.3, 1),
        );
        cuff.position.copy(wrist).addScaledVector(down, 0.012);
        cuff.quaternion.setFromUnitVectors(up, down.clone().negate());
        band.position.copy(end).addScaledVector(down, -0.004);
        band.quaternion.setFromUnitVectors(V(0, 0, 1), down);
      }
    },
    dispose: () => letGo(group),
  };
}
