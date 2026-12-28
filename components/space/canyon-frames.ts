/**
 * What holds the old mine up (docs/specs/drive-canyon-race.md, "Held together"): frames of steel or
 * timber that follow the vault in straight pieces, beams along them, boards that keep the loose rock
 * back, and the lamps in two straight rows on brackets. Asked 2026-12-28: "wooden or metallic
 * structures that hold the cave together … like you have in actual mines". Where they stand is
 * lib/art/space-canyon-frames.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { lampOf } from '@/lib/art/space-canyon-dark';
import {
  FRAMES,
  type FrameKind,
  type MineFrame,
  nextFrame,
  underSky,
} from '@/lib/art/space-canyon-frames';
import { caveHalf } from '@/lib/art/space-canyon-land';
import { settle, under, V } from './canyon-mine';
import { Forge, halos, type Tone } from './copper';
import { AIR } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';

/** Dark steel with rust in it, and old grey-brown timber. */
export const FRAME_TONES: Record<FrameKind, Record<Tone, string>> = {
  steel: { sand: '#a08c76', copper: '#8a583c', burnt: '#66503f', iron: '#332a26' },
  timber: { sand: '#cfae7e', copper: '#ac8659', burnt: '#8a633f', iron: '#33281f' },
};

/** Where a frame bends, from foot to foot (as `under` counts across the cave). */
export const JOINTS = [-1, -0.74, -0.4, 0, 0.4, 0.74, 1];
/** The joints that carry a row of lamps. */
export const LIT = [2, 4];
/** How far under its joint a lamp hangs (m). */
export const HUNG = 3.3;
/** How far the middle of a beam lies in from the rock, and how thick it is (m). */
const INN = 3.2;
const THICK = { steel: 1.15, timber: 1.7 };

/** The corners of a frame; its middle stands highest, so no beam of it is level. */
export function cornersOf(f: MineFrame, inn = INN): THREE.Vector3[] {
  return JOINTS.map((u, i) => V(...under(f.s + (f.skew * u) / 2, u, i === 3 ? inn - 1.9 : inn)));
}
const between = (a: THREE.Vector3, b: THREE.Vector3, u: number) => a.clone().lerp(b, u);

function frame(f: Forge, m: MineFrame, i: number) {
  const at = cornersOf(m);
  const t = THICK[m.kind];
  const wood = m.kind === 'timber';
  const paint = (k: number) => (wood ? ((i + k) % 3 ? 'burnt' : 'copper') : 'burnt');
  for (let k = 0; k < at.length - 1; k++) {
    const [a, b] = [at[k], at[k + 1]];
    if (m.broken && k === 3) {
      // This one has snapped: half of it hangs from its joint, clear of whoever flies under it.
      f.bar(b, between(b, a, 0.62).add(V(0, -5, 0)), t, paint(k));
      continue;
    }
    // Timber runs past its joint, steel meets it under a plate.
    const over = wood ? 0.05 : 0;
    f.bar(between(a, b, -over), between(a, b, 1 + over), t, paint(k));
    if (!wood) {
      // The two lips of the beam, so it reads as steel and not as a stick.
      const lift = V(0, t * 0.62, 0);
      f.bar(a.clone().add(lift), b.clone().add(lift), t * 0.42, 'copper');
      f.bar(a.clone().sub(lift), b.clone().sub(lift), t * 0.42, 'iron');
    }
  }
  // Knees across each corner, and at the joints plates with their bolts.
  for (let k = 1; k < at.length - 1; k++) {
    if (m.broken && (k === 3 || k === 4)) continue;
    const [a, p, b] = [at[k - 1], at[k], at[k + 1]];
    const reach = (q: THREE.Vector3) => p.clone().add(q.clone().sub(p).setLength(5.2));
    f.bar(reach(a), reach(b), t * 0.55, wood ? 'burnt' : 'iron');
    if (!wood) f.box([2.6, 2.6, 2.6], [p.x, p.y - 1.3, p.z], 'copper', { plate: 1.3 });
    else f.box([2.5, 0.7, 2.5], [p.x, p.y - 0.35, p.z], 'iron', { plate: 1.2 });
  }
  for (const p of [at[0], at[at.length - 1]])
    f.box([4.2, 2.6, 4.2], [p.x, p.y - 1, p.z], wood ? 'sand' : 'iron', { taper: 0.82, plate: 2 });
}

/** What runs from one frame to the next: a beam at every corner, and boards against the rock. */
function along(f: Forge, a: MineFrame, b: MineFrame, i: number) {
  const r = chance(900 + i);
  const [p, q] = [cornersOf(a, INN - 0.9), cornersOf(b, INN - 0.9)];
  const wood = a.kind === 'timber';
  for (let k = 1; k < JOINTS.length - 1; k++)
    if (!((a.broken || b.broken) && k === 3)) f.bar(p[k], q[k], 0.75, wood ? 'burnt' : 'iron');
  const [up, on] = [cornersOf(a, INN - 1.9), cornersOf(b, INN - 1.9)];
  for (let k = 1; k < JOINTS.length - 2; k++)
    for (let j = 0; j < 7; j++) {
      const v = (j + 0.5) / 7;
      const u = JOINTS[k] + (JOINTS[k + 1] - JOINTS[k]) * v;
      // Boards have fallen here and there, and there are none where the sun comes in.
      const gone = r() < 0.34 || underSky(a.s + 6, Math.sin((u * Math.PI) / 2) * caveHalf(a.s));
      if (gone) continue;
      const slip = r() < 0.12 ? -1.6 : 0;
      f.bar(
        between(up[k], up[k + 1], v),
        between(on[k], on[k + 1], v).add(V(0, slip, 0)),
        wood ? 1.25 : 0.95,
        r() < 0.4 ? 'copper' : r() < 0.5 ? 'burnt' : wood ? 'sand' : 'iron',
      );
    }
}

/** A lamp in a cage on a short bracket under a joint, and a wire pulled tight to the next. */
function lit(f: Forge, a: MineFrame, b: MineFrame | null, i: number) {
  const [p, q] = [cornersOf(a), b ? cornersOf(b) : null];
  LIT.forEach((k, row) => {
    if (a.broken && k === 4) return;
    const c = p[k];
    const y = c.y - HUNG;
    f.bar(c.clone().add(V(0, -0.8, 0)), V(c.x, y + 0.9, c.z), 0.26, 'iron');
    f.shaft([0.95, 0.95, 0.35], [c.x, y + 0.75, c.z], 'iron', { seg: 10 });
    // The broken ones have a light of their own (canyon-lamps.ts); the dead ones are black glass.
    const still = lampOf(i, row);
    if (still !== 'broken')
      f.shaft([0.55, 0.62, 1.35], [c.x, y - 0.6, c.z], still === 'dead' ? 'iron' : 'neon', {
        seg: 8,
      });
    if (still === 'lit') f.lamp(c.x, y, c.z, 34, 1.3, i % 2 ? 7 : 9);
    if (!q) return;
    const [m, n] = [c, q[k]].map((e): [number, number, number] => [e.x, e.y - 1.9, e.z]);
    f.cable(m, n, 0.4, 0.12);
  });
}

export function framesView(): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  for (const kind of ['steel', 'timber'] as const)
    later(() => {
      const f = new Forge(false, FRAME_TONES[kind]);
      FRAMES.forEach((m, i) => {
        if (m.kind !== kind) return;
        const next = nextFrame(i);
        frame(f, m, i);
        lit(f, m, next, i);
        if (next) along(f, m, next, i);
      });
      spills.push(...settle(group, f, `frames of ${kind}`));
    });
  later(() => group.add(halos(spills, AIR.uAirT)));
  return group;
}
