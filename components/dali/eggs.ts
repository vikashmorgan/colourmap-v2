/**
 * The eggs Dalí paints on Mars (docs/specs/drive-dali.md), drawn: the wet golden line of the one he
 * is at, those that hang in the sky, those that lie in the sand, whole or open, and what was in them.
 * The rules are lib/art/dali-eggs.ts.
 */

import * as THREE from 'three';
import { inAir } from '@/components/space/mars-air';
import { eggGold, eggShape } from '@/components/space/mars-eggs';
import {
  EGG_TIME,
  type Eggs,
  eggLineAt,
  nextGold,
  SAND_SLOTS,
  type SandEgg,
  SKY_SLOTS,
  type SkyEgg,
  sandEggAt,
  skyHigh,
} from '@/lib/art/dali-eggs';
import { type Work, workOf } from '@/lib/art/dali-stroll';
import type { Land } from '@/lib/art/lizard-ride';
import { eggBob, eggWide } from '@/lib/art/mars-eggs';
import { buildBubbles } from './bubbles';
import { buildFinds } from './finds';
import { Hose, letGo, smooth, uneven, V } from './solids';

const STEPS = 160;
const ROUND = 6;
/** Where a shell breaks, on an egg 2 long, and how jagged. */
const CRACK = { at: 0.12, jag: 0.075, teeth: 15 };
/** The most that lie in the sand at once, and that hang in the sky: his, the riddles', the hatched. */
const MOST = { sand: SAND_SLOTS.length + 2, sky: SKY_SLOTS.length + 12 };

export interface EggsView {
  group: THREE.Group;
  update(t: number, eggs: Eggs, work: Work | null, floor: Land['floor']): void;
  dispose(): void;
}

/** One part of a shell broken in two: the cup in the sand, or the cap that falls off it. */
export function shellPart(cap: boolean): THREE.BufferGeometry {
  const around = CRACK.teeth * 4;
  const rows = 14;
  const g = new THREE.LatheGeometry(
    Array.from({ length: rows + 1 }, () => new THREE.Vector2(1, 0)),
    around,
  );
  const at = g.attributes.position as THREE.BufferAttribute;
  const out = g.attributes.normal as THREE.BufferAttribute;
  const n = V(0, 0, 0);
  const edge = Math.acos(-CRACK.at);
  for (let j = 0; j <= around; j++) {
    const tooth = Math.abs(((j / 4) % 1) * 2 - 1) * (0.5 + uneven(Math.floor(j / 4) % CRACK.teeth));
    const jag = edge + CRACK.jag * (tooth - 0.5) * 2;
    for (let i = 0; i <= rows; i++) {
      const a = cap ? jag + (Math.PI - jag) * (i / rows) : jag * (i / rows);
      const up = -Math.cos(a);
      const r = Math.max(0.0001, eggWide(up));
      const turn = (j / around) * Math.PI * 2;
      const [x, z] = [Math.sin(turn), Math.cos(turn)];
      at.setXYZ(j * (rows + 1) + i, x * r, up, z * r);
      // Those of the whole egg, so that no seam shows before it breaks.
      const d = 0.002;
      const steep = Math.abs(up) > 0.99 ? -1e3 * up : (eggWide(up + d) - eggWide(up - d)) / (2 * d);
      n.set(x, -steep, z).normalize();
      out.setXYZ(j * (rows + 1) + i, n.x, n.y, n.z);
    }
  }
  return g;
}

/** How far a shell stands open, 0 to 1. */
const openOf = (s: SandEgg) =>
  s.state === 'sink' ? 1 : s.state === 'open' ? smooth(0.25, EGG_TIME.open, s.since) : 0;

export function buildEggs(env: THREE.Texture | null): EggsView {
  const group = new THREE.Group();
  const gold = eggGold();
  const shell = new THREE.MeshStandardMaterial({
    color: '#dcc7a4',
    roughness: 0.5,
    envMap: env,
    envMapIntensity: 0.6,
    side: THREE.DoubleSide,
  });
  inAir(shell, { ownSand: true });
  const whole = eggShape();
  const many = (g: THREE.BufferGeometry, m: THREE.Material, n: number, cast = true) => {
    const o = new THREE.InstancedMesh(g, m, n);
    o.count = 0;
    o.frustumCulled = false;
    o.castShadow = cast;
    group.add(o);
    return o;
  };
  const sky = many(whole, gold, MOST.sky, false);
  const parts = [shellPart(false), shellPart(true)];
  const sand = [gold, shell].map((m) => parts.map((p) => many(p, m, MOST.sand)));

  const moonSkin = new THREE.MeshStandardMaterial({
    color: '#f0d9b0',
    emissive: '#c98a48',
    emissiveIntensity: 0.35,
    roughness: 0.9,
  });
  inAir(moonSkin, { ownSand: true });
  const moon = new THREE.Mesh(moonShape(), moonSkin);
  moon.visible = false;
  group.add(moon);

  // The one he is at: its line, wet, and the egg that fills it.
  const work = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({
    color: '#f0a020',
    emissive: '#ff7a00',
    emissiveIntensity: 0.7,
    metalness: 0.6,
    roughness: 0.25,
    envMap: env,
  });
  const line = new Hose(
    STEPS,
    ROUND,
    (u) => 0.042 * (0.8 + 0.4 * Math.sin(u * 41) * Math.sin(u * 17)),
  );
  line.lay(
    Array.from({ length: 49 }, (_, i) => {
      const [x, y] = eggLineAt(i / 48);
      return V(x * 1.01, y * 1.01, 0);
    }),
    V(0, 0, 1),
  );
  const stroke = new THREE.Mesh(line.geo, paint);
  const wet = eggGold(true);
  const fresh = new THREE.Mesh(whole, wet);
  work.add(stroke, fresh);
  work.visible = false;
  group.add(work);

  const finds = buildFinds(env);
  const bubbles = buildBubbles(whole);
  group.add(finds.group, bubbles.group);

  const m = new THREE.Matrix4();
  const lid = new THREE.Matrix4();
  const part = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const tilt = new THREE.Vector3();
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();

  const placeSky = (t: number, e: SkyEgg, floor: Land['floor']) => {
    const calm = smooth(0, 5, e.since);
    const bob = eggBob(e.half) * 0.7 * calm * Math.sin(t * 0.45 + e.id * 1.7);
    at.set(e.pos[0], floor(...e.pos) + skyHigh(e) + bob, e.pos[1]);
    const nod = calm * 0.2;
    tilt.set(nod * Math.sin(t * 0.23 + e.id), t * 0.05 * calm, nod * Math.cos(t * 0.31 + e.id * 3));
    q.setFromEuler(new THREE.Euler(tilt.x, tilt.y, tilt.z));
    return m.compose(at, q, size.setScalar(e.half));
  };

  const placeSand = (s: SandEgg, floor: Land['floor']) => {
    const { pos, high, half } = sandEggAt(s);
    at.set(pos[0], floor(...pos) + high, pos[1]);
    const falls = s.state === 'fall' ? s.since / EGG_TIME.fall : 1;
    const way = s.slot * 2.4;
    // It shakes before it opens.
    const shake =
      s.state === 'open' && s.since < 0.35 ? 0.07 * Math.sin(s.since * 70) * (1 - s.since) : 0;
    const lean = 0.3 * smooth(0, 1, falls) + shake;
    q.setFromAxisAngle(tilt.set(Math.cos(way), 0, Math.sin(way)), lean);
    return m.compose(at, q, size.setScalar(half));
  };

  return {
    group,
    update(t, eggs, now, floor) {
      moon.visible = false;
      let n = 0;
      const going: Parameters<typeof bubbles.update>[1] = [];
      for (const e of eggs.sky) {
        placeSky(t, e, floor);
        if (e.kind === 'moon') {
          moon.visible = true;
          m.decompose(moon.position, moon.quaternion, moon.scale);
        } else if ((e.pop ?? -1) > 0) going.push({ egg: e, at: m.clone() });
        else if (n < MOST.sky) sky.setMatrixAt(n++, m);
      }
      bubbles.update(t, going);
      sky.count = n;
      sky.instanceMatrix.needsUpdate = true;

      const counts = [0, 0];
      for (const s of eggs.sand) {
        const kind = s.gold ? 0 : 1;
        const i = counts[kind]++;
        placeSand(s, floor);
        sand[kind][0].setMatrixAt(i, m);
        // The cap tips over the edge of the crack and hangs there.
        const open = openOf(s);
        const hinge = eggWide(CRACK.at);
        lid
          .makeTranslation(hinge, CRACK.at, 0)
          .multiply(part.makeRotationZ(-1.95 * open * (1 + 0.08 * Math.sin(open * 9))))
          .multiply(part.makeTranslation(-hinge, -CRACK.at, 0));
        sand[kind][1].setMatrixAt(i, m.multiply(lid));
      }
      sand.forEach((pair, kind) => {
        for (const o of pair) {
          o.count = counts[kind];
          o.instanceMatrix.needsUpdate = true;
        }
      });

      work.visible = !!now;
      if (now) {
        const { drawn, real } = workOf(now);
        work.position.set(now.pos[0], floor(...now.pos) + now.high, now.pos[1]);
        work.rotation.y = now.yaw;
        work.scale.setScalar(now.half);
        line.geo.setDrawRange(0, Math.round(drawn * STEPS) * ROUND * 6);
        fresh.visible = real > 0;
        wet.uniforms.uDone.value = -1.2 + 2.4 * real;
        wet.uniforms.uPlain.value = now.sky || nextGold(eggs) ? 0 : 1;
        // The line goes into the shell as that closes over it.
        stroke.scale.setScalar(1 - 0.06 * smooth(0.7, 1, real));
      }
      finds.update(t, eggs, floor);
    },
    dispose() {
      finds.dispose();
      bubbles.dispose();
      letGo(group);
    },
  };
}

/** A small old moon, with holes in it. */
function moonShape(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 12);
  const at = g.attributes.position as THREE.BufferAttribute;
  const p = V(0, 0, 0);
  const holes = Array.from({ length: 16 }, (_, i) => ({
    c: V(uneven(i) - 0.5, uneven(i, 1) - 0.5, uneven(i, 2) - 0.5).normalize(),
    r: 0.16 + 0.3 * uneven(i, 3) ** 2,
  }));
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i).normalize();
    let h = 1;
    for (const { c, r } of holes) {
      const d = p.distanceTo(c) / r;
      if (d < 1.3) h += r * (d < 1 ? 0.3 * (d * d - 1) + 0.06 : 0.06 * (1 - (d - 1) / 0.3));
    }
    at.setXYZ(i, p.x * h, p.y * h, p.z * h);
  }
  g.computeVertexNormals();
  return g;
}
