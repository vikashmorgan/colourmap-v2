import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { canyonProfile, caveRoof, onCanyon } from '@/lib/art/space-canyon-land';
import { frameLamps, lampsView } from './canyon-lamps';

describe('the failing lamps', () => {
  const lamps = frameLamps();
  const broken = lamps.filter((l) => l.seed !== null);

  it('hang under the frames, over the riders', () => {
    expect(broken.length).toBeGreaterThan(8);
    expect(lamps.length).toBeGreaterThan(broken.length);
    for (const { at, s } of lamps) {
      const { off } = onCanyon(at.x, at.z);
      expect(at.y).toBeGreaterThan(canyonProfile(s, off) + 8);
      expect(at.y).toBeLessThan(caveRoof(s, off));
    }
  });

  it('each flicker to their own beat while the good ones burn on', () => {
    const v = lampsView();
    const bulbs = v.group.children.find((o) => o.userData.broken) as THREE.InstancedMesh;
    const beams = v.group.children.find((o) => o.userData.beams) as THREE.InstancedMesh;
    const on = () => Array.from(beams.geometry.attributes.aOn.array);
    v.update(1);
    const was = on();
    v.update(2.4);
    const now = on();
    expect(bulbs.count).toBe(broken.length);
    expect(new Set(now.slice(0, broken.length)).size).toBeGreaterThan(broken.length / 2);
    expect(now.slice(0, broken.length)).not.toEqual(was.slice(0, broken.length));
    expect(now.slice(broken.length).every((k) => k === 1)).toBe(true);
    const c = new THREE.Color();
    bulbs.getColorAt(0, c);
    expect(c.r).toBeGreaterThan(0.1);
  });
});
