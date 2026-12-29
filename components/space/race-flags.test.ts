import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BANNERS } from '@/lib/art/space-race-fans';
import { banner, bannerLong, canPaint, flagsView } from './race-flags';

describe('the flags', () => {
  it('are one drawing, each where its bearer holds it', () => {
    const flag = { kind: 'checks', size: 4, paint: 0 } as const;
    const all = [0, 1, 2].map((i) => ({
      at: new THREE.Vector3(i, 0, 0),
      yaw: 0,
      flag,
      wild: 1,
      beat: 0.2 * i,
    }));
    const v = flagsView(all);
    expect((v.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(3);
    all[2].at.set(5, 6, 7);
    v.update();
    const at = v.mesh.geometry.getAttribute('aAt');
    expect([at.getX(2), at.getY(2), at.getZ(2)]).toEqual([5, 6, 7]);
  });
});

describe('the banners', () => {
  it('can paint every letter of what they say', () => {
    for (const b of [...BANNERS.canyon, ...BANNERS.rally])
      expect(canPaint(b.says), b.says).toBe(true);
    expect(canPaint('?')).toBe(false);
  });

  it('are as long as their words, with paint on them', () => {
    expect(bannerLong('DUST AND GLORY')).toBeGreaterThan(bannerLong('MARROW'));
    const b = banner('THE OX', 3, 1);
    const size = new THREE.Box3().setFromObject(b).getSize(new THREE.Vector3());
    expect(size.x).toBeCloseTo(bannerLong('THE OX') * 3, 0);
  });
});
