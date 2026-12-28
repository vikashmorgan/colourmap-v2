/**
 * The pipes and high roads of the Mars races (docs/specs/drive-canyon-race.md, "Several lines"): where
 * you can ride is lib/art/race-decks.ts, here is what it looks like. Old copper pipe in collars, or
 * planks on two beams, held out over the way by arms from the rock, with lamps where each begins so
 * you see it in time. Asked 2026-12-28: "tracks and lines and side options".
 */

import * as THREE from 'three';
import {
  DECK_HALF,
  DECK_RAMP,
  type Deck,
  type DeckLand,
  deckRise,
  deckTop,
  PIPE_R,
} from '@/lib/art/race-decks';
import { HULL } from '@/lib/art/space-canyon-ship';
import { V } from './canyon-mine';
import type { Forge } from './copper';
import { chance } from './mars-land';

/** Metres between two arms. */
const ARM = 27;

/** Builds one deck into a Forge that counts heights from the desert floor. */
export function buildDeck(f: Forge, land: DeckLand, d: Deck, seed: number) {
  const r = chance(seed);
  const at = (s: number, side = 0, up = 0) => {
    const [x, y, z] = deckTop(land, d, s);
    const { yaw } = land.at(s);
    return V(x + Math.cos(yaw) * side, y + deckRise(d, s, side) + up, z - Math.sin(yaw) * side);
  };
  const half = DECK_HALF[d.kind];
  const long = d.to - d.from;
  if (d.kind === 'pipe') {
    const n = Math.round(long / 9);
    const pts = Array.from({ length: n + 1 }, (_, i) => at(d.from + (long * i) / n, 0, -PIPE_R));
    f.pipe(
      pts.map((p) => [p.x, p.y, p.z]),
      PIPE_R,
      'copper',
      14,
    );
    // Collars, a worn bright line along its top, and its torn end.
    for (let i = 1; i <= n; i += 2) {
      const [a, b] = [pts[i - 1], pts[i]];
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      f.at(b.x, b.y, b.z, q, () =>
        f.shaft([PIPE_R * 1.14, PIPE_R * 1.14, 1.1], [0, -0.5, 0], i % 4 === 1 ? 'iron' : 'burnt', {
          seg: 16,
        }),
      );
    }
    for (let i = 0; i < n; i++)
      f.bar(
        pts[i].clone().add(V(0, PIPE_R * 0.95, 0)),
        pts[i + 1].clone().add(V(0, PIPE_R * 0.95, 0)),
        0.34,
        'sand',
      );
  } else {
    const step = 2.6;
    // Of the way through the ship only its ramp is planks: the rest is the hull (canyon-ship.ts).
    const end = d.kind === 'ship' ? d.from + HULL.ramp + 1 : d.to;
    for (let s = d.from; s < end - 1; s += step) {
      const tone = (['burnt', 'copper', 'burnt', 'sand'] as const)[Math.floor(r() * 4)];
      // Into the ship each row bends up at both sides, in short boards.
      const n = d.kind === 'ship' && s > d.from + 18 ? 7 : 1;
      const [from, wide] = [-half - r() * 0.8, half * 2 + r() * 1.4];
      for (let i = 0; i < n; i++) {
        const [p, q] = [
          at(s, from + (wide * i) / n, -0.3),
          at(s, from + (wide * (i + 1)) / n, -0.3),
        ];
        const c = p.clone().lerp(q, 0.5);
        const flat = new THREE.Quaternion().setFromEuler(
          // Each lies along the climb, not level like a stair.
          new THREE.Euler(
            -Math.atan2(at(s + 2).y - at(s).y, 2),
            land.at(s).yaw + (r() - 0.5) * 0.05,
            Math.atan2(q.y - p.y, wide / n),
            'YXZ',
          ),
        );
        f.at(c.x, c.y - 0.1, c.z, flat, () =>
          f.box([p.distanceTo(q) * 1.02, 0.4, step * 0.9], [0, 0, 0], tone, { plate: 2.4 }),
        );
      }
    }
    for (let s = d.from; s < end - 1; s += 12) {
      const e = Math.min(s + 12, end);
      for (const k of [-1, 1])
        f.bar(at(s, k * half * 0.7, -1.2), at(e, k * half * 0.7, -1.2), 0.9, 'iron');
      // A low kerb, broken here and there.
      for (const k of [-1, 1])
        if (r() < 0.8) f.bar(at(s, k * half, 0.35), at(e, k * half, 0.35), 0.3, 'burnt');
    }
  }
  // Arms out of the rock on the wall's side: over your head when you ride under it.
  const out = Math.sign(d.off[1]);
  for (let s = d.from + DECK_RAMP * 0.8, i = 0; d.kind !== 'ship' && s < d.to - 6; s += ARM, i++) {
    const thick = d.kind === 'pipe' ? PIPE_R * 2 : 1.4;
    const [p, near] = [at(s, 0, -thick), at(s, out * half * 0.8, -thick)];
    // Down to where the scree comes up to meet it.
    let reach = half + 6;
    while (reach < 60) {
      const q = at(s + 4, out * reach);
      if (land.floor(q.x, q.z) > p.y - 9) break;
      reach += 4;
    }
    // On the open plain nothing comes up to meet it: a leg close by.
    if (reach >= 60) reach = half + 9;
    const foot = at(s + 4, out * reach);
    foot.y = land.floor(foot.x, foot.z) - 2;
    f.truss(near, foot, 1.8, 0.42, i % 2 ? 'burnt' : 'iron');
    f.bar(at(s, -out * half * 0.8, -thick), near, 0.8, 'iron');
    if (d.kind === 'pipe') {
      const { yaw } = land.at(s);
      f.at(p.x, p.y + PIPE_R, p.z, yaw, () =>
        f.box([PIPE_R * 2.5, 0.9, 1.6], [0, -PIPE_R - 0.7, 0], 'iron'),
      );
    }
  }
  // Two leaning posts with lamps where it comes out of the sand, and one at its end.
  for (const k of [-1, 1]) {
    const foot = at(d.from + 6, k * (half + 2.4), -3);
    const top = at(d.from + 10, k * (half + 1.8), 8 + (k > 0 ? 1 : 0));
    f.bar(foot, top, 0.6, 'burnt');
    f.shaft([0.7, 0.5, 1.3], [top.x, top.y, top.z], 'neon', { seg: 8 });
    f.lamp(top.x, top.y + 0.6, top.z, 30, 1.4, 11);
  }
  if (d.kind === 'ship') return;
  const end = at(d.to - 3, out * (half + 0.6));
  f.bar(end, end.clone().add(V(0, 5, 0)), 0.4, 'iron');
  f.shaft([0.6, 0.4, 1.1], [end.x, end.y + 5, end.z], 'neon', { seg: 8 });
  f.lamp(end.x, end.y + 5.5, end.z, 22, 1.2, 9, 1.6);
}
