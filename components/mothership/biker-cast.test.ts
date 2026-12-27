import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DUST_RIDERS_GANG } from './biker-cast';
import { armsShow, BIKERS, type BikerWear } from './biker-jackets';
import { rebelRobot } from './rebel-robot';

const wearOf = (n: number) => DUST_RIDERS_GANG[n].choice.biker as BikerWear;

describe('the Dust Riders', () => {
  it('are one gang, each with their own jacket, bike and old paint', () => {
    const n = DUST_RIDERS_GANG.length;
    expect(new Set(DUST_RIDERS_GANG.map((_, i) => wearOf(i).kind)).size).toBe(
      Object.keys(BIKERS).length,
    );
    expect(new Set(DUST_RIDERS_GANG.map((b) => b.bike)).size).toBe(n);
    const paints = DUST_RIDERS_GANG.map((b) => {
      const tone = b.choice.head?.tone;
      if (!tone || typeof tone === 'string') throw new Error('no paint of their own');
      expect(tone.painted).toBe(true);
      // Black on black is not cool: under the leather everybody is a colour.
      expect(new THREE.Color(tone.plate).getHSL({ h: 0, s: 0, l: 0 }).l).toBeGreaterThan(0.08);
      return tone.plate;
    });
    expect(new Set(paints).size).toBe(n);
  });

  it.each(
    DUST_RIDERS_GANG.map((b, i) => [b.bike, i] as const),
  )('on the %s: the sign, trousers and tall boots', (_, i) => {
    expect(wearOf(i).sign).toBe(true);
    const d = rebelRobot('plain', null, DUST_RIDERS_GANG[i].choice, false);
    const parts = new Set<string>();
    d.root.traverse((o) => {
      if (o.userData.part) parts.add(o.userData.part);
    });
    for (const part of ['biker soft', 'biker weave', 'trousers weave', 'shin soft', 'boot soft'])
      expect(parts, part).toContain(part);
    const box = new THREE.Box3().setFromObject(d.root, true);
    expect(box.max.y - box.min.y).toBeGreaterThan(1.7);
    expect(parts.has('arm metal')).toBe(armsShow(wearOf(i)));
  });
});
