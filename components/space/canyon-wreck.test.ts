import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  canyonEdge,
  canyonProfile,
  onCanyon,
  ROUND,
  ROUNDS,
  WRECK,
} from '@/lib/art/space-canyon-land';
import { TOWN, wreckView } from './canyon-wreck';

const corners = (g: THREE.Object3D, see: (x: number, y: number, z: number) => void) =>
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 7) see(p.getX(i), p.getY(i), p.getZ(i));
  });

describe('the wrecks and the round gates', () => {
  const v = wreckView();
  const part = (name: string) => v.children.filter((o) => o.userData.canyon === name);

  it('has a mothership in two halves, one on each side, with the way open between', () => {
    const halves = part('mothership');
    expect(halves).toHaveLength(2);
    const sides = halves.map((h) => {
      let sum = 0;
      corners(h, (x, y, z) => {
        const { s, off } = onCanyon(x, z);
        sum += off;
        // Nobody is hit by what hangs there.
        if (Math.abs(off) < 40 && Math.abs(s - WRECK.s) < 120)
          expect(y - canyonProfile(s, 0)).toBeGreaterThan(10);
      });
      return Math.sign(sum);
    });
    expect(sides[0]).toBe(-sides[1]);
  });

  it('has ribs, an engine and scrap in the graveyard', () => {
    for (const n of ['ribs', 'engine', 'scrap', 'rounds']) expect(part(n)).toHaveLength(1);
  });

  it('keeps the round gates open for a racer', () => {
    for (const r of part('rounds'))
      corners(r, (x, y, z) => {
        const { s, off } = onCanyon(x, z);
        if (!ROUNDS.some((q) => Math.abs(s - q) < 8)) return;
        const up = y - canyonProfile(s, 0);
        if (Math.abs(off) < ROUND.radius * 0.5) expect(up < 2 || up > 20).toBe(true);
      });
  });

  it('stands the round houses beside the way', () => {
    const end = ROUNDS[ROUNDS.length - 1];
    for (const t of TOWN) expect(canyonEdge(end - t.back) + 3).toBeGreaterThan(20);
    expect(new Set(TOWN.map((t) => t.side)).size).toBe(2);
  });
});
