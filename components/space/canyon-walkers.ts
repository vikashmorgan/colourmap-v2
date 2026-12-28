/**
 * Travellers crossing the canyon's sand on foot (docs/specs/drive-canyon-race.md, "Travellers"). Asked
 * 2026-12-28 ("Go all"): small parties with packs, who stop and turn to look as you pass. They are drawn
 * with everybody else in the canyon (canyon-crowd.ts); where each one is: lib/art/space-canyon-sights.ts.
 */

import type { FolkName } from '@/components/canyon/folk';
import { PARTIES, STROLL, walkerAt } from '@/lib/art/space-canyon-sights';
import { DYES, lightAt, type Person } from './canyon-crowd';

export interface Walkers {
  people: Person[];
  /** `you`: whom they look at, or null when nobody rides. */
  update(dt: number, you: readonly [number, number, number] | null): void;
}

/** Hoods, wide hats and beams, against the sun. */
const LOOKS: FolkName[] = ['pilgrim', 'drover', 'porter'];

const near = (from: number, to: number, k: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

export function walkers(): Walkers {
  const all = PARTIES.flatMap((p, k) =>
    Array.from({ length: p.many }, (_, i) => {
      const own = (k * 0.37 + i * 0.29) % 1;
      const { x, y, z, yaw } = walkerAt(p, i, 20 * k);
      const size = 0.94 + 0.14 * own;
      const person: Person = {
        name: LOOKS[(k + i) % LOOKS.length],
        mood: 'walk',
        at: [x, y, z],
        yaw,
        size: [size, size],
        lit: lightAt(x, y, z),
        beat: own,
        lively: -1,
        dye: DYES[(k * 3 + i) % DYES.length],
      };
      /** Seconds they have walked, and how much they are walking now. */
      return { p, i, gone: 20 * k, go: 1, person };
    }),
  );
  let turn = 0;
  return {
    people: all.map((w) => w.person),
    update(dt, you) {
      for (const w of all) {
        const at = walkerAt(w.p, w.i, w.gone);
        const [dx, dz] = you ? [you[0] - at.x, you[2] - at.z] : [1e6, 0];
        const stop = Math.hypot(dx, dz) < STROLL.near;
        w.go += ((stop ? 0 : 1) - w.go) * Math.min(1, dt * 4);
        w.gone += dt * w.go;
        // Turned to you while you pass, then back to their way.
        const to = stop ? Math.atan2(dx, dz) : at.yaw;
        w.person.yaw = near(w.person.yaw, to, Math.min(1, dt * (stop ? 5 : 2.4)));
        w.person.at = [at.x, at.y, at.z];
        w.person.lively = -w.go;
      }
      // The light where they stand changes slowly: one of them each frame.
      turn = (turn + 1) % all.length;
      const { person } = all[turn];
      person.lit = lightAt(...person.at);
    },
  };
}
