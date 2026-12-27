import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ahead, beside, shop } from './kit';
import { crownOf, MOUTHED, SKULL_KINDS, SKULLS, skullSkin } from './skulls';
import { TONES } from './tones';

const s = { p: shop(null, false), g: new THREE.Group(), t: TONES.rebel };

describe('the skulls', () => {
  it.each(SKULL_KINDS)('%s has skin where its face and ears go', (kind) => {
    const k = SKULLS[kind];
    expect(ahead(k.whole, 0, k.eye)).toBeGreaterThan(0.05);
    expect(ahead(k.whole, 0, k.mouth)).toBeGreaterThan(0.03);
    for (const side of [-1, 1]) expect(beside(k.whole, side, ...k.ear)).toBeGreaterThan(0.05);
  });

  it.each(SKULL_KINDS)('%s is closed inside its box, and light on a phone', (kind) => {
    const geo = skullSkin(s, SKULLS[kind], null);
    geo.computeBoundingBox();
    const [box, [x, y, z]] = [
      geo.boundingBox as THREE.Box3,
      SKULLS[kind].reach ?? [0.112, 0.15, 0.13],
    ];
    expect(box.max.x).toBeLessThan(x - 0.004);
    expect(box.max.y).toBeLessThan(y - 0.004);
    expect(box.min.y).toBeGreaterThan(0.004 - y);
    expect(box.min.z).toBeGreaterThan(0.004 - z);
    expect((geo.index?.count ?? 0) / 3).toBeLessThan(16000);
  });

  it.each(MOUTHED)('%s has a mouth of its own, open under the eyes', (kind) => {
    const { whole, carved, eye } = SKULLS[kind];
    let open = 0;
    for (let y = -0.11; y < eye - 0.03; y += 0.001) {
      const z = ahead(whole, 0, y) - 0.008;
      if ((carved?.(whole(0, y, z), 0, y, z) ?? -1) > 0) open++;
    }
    expect(open).toBeGreaterThan(3);
  });

  it('runs the crown from the brow over the top to the nape', () => {
    const at = crownOf(SKULLS.bell);
    expect(at(0).z).toBeGreaterThan(0.05);
    expect(at(0.5).y).toBeGreaterThan(0.12);
    expect(at(1).z).toBeLessThan(-0.05);
  });
});
