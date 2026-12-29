import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { deckRise } from '@/lib/art/race-decks';
import { MARS_GROUND } from '@/lib/art/space';
import { HULL, HULLS, hullMiddle, ROWS } from '@/lib/art/space-canyon-ship';
import { RALLY_HULLS } from '@/lib/art/space-rally-ship';
import { shipView, sunFar, sunIn } from './canyon-ship';

describe.each([
  ['broken ship of the canyon', HULLS],
  ['wrecks of the Mars Rally', RALLY_HULLS],
])('the way through the %s', (_, hulls) => {
  const v = shipView(hulls);

  it('stands on the desert floor and is light enough', () => {
    expect(v.position.y).toBe(MARS_GROUND);
    let tris = 0;
    v.traverse((o) => {
      if (o instanceof THREE.Mesh)
        tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    });
    expect(tris).toBeGreaterThan(10_000);
    expect(tris).toBeLessThan(400_000);
  });

  it('leaves the ride through it free', () => {
    let bad = 0;
    v.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !o.geometry.attributes.aBake) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 7) {
        const { s } = hulls[0].land.on(p.getX(i), p.getZ(i));
        const h = hulls.find((q) => s > q.from + 4 && s < q.from + q.long - 12);
        if (!h) continue;
        const { at, yaw } = hullMiddle(h, s - h.from);
        const left = (p.getX(i) - at[0]) * Math.cos(yaw) - (p.getZ(i) - at[2]) * Math.sin(yaw);
        if (Math.abs(left) > 13) continue;
        const over = p.getY(i) - (at[1] - HULL.lift) - deckRise(h.deck, s, left);
        if (over > 1.2 && over < 8) bad++;
      }
    });
    expect(bad).toBe(0);
  });

  it('lets the sun in on one side, down to the floor', () => {
    for (const h of hulls) {
      const s = sunIn(h, h.long / 2);
      expect(Math.hypot(...s)).toBeCloseTo(1, 1);
      const far = ROWS.map((r) => sunFar(h, h.long / 2, r.round));
      expect(far.some((d) => d === null)).toBe(true);
      const lit = far.filter((d): d is number => d !== null);
      expect(lit.length).toBeGreaterThan(0);
      for (const d of lit) {
        expect(d).toBeGreaterThan(5);
        expect(d).toBeLessThan(90);
      }
    }
  });
});
