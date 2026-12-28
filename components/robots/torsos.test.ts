import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { shop } from './kit';
import { TONES } from './tones';
import { robotTorso, TORSO_KINDS } from './torsos';

// Under coverage on a slow CI machine a build here takes most of the usual 15 seconds.
vi.setConfig({ testTimeout: 60_000 });

const make = (kind: (typeof TORSO_KINDS)[number], fine = false) =>
  robotTorso(kind, { p: shop(null, fine), t: TONES.rebel });
const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o, true);
const count = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) n += m.geometry.index.count / 3;
  });
  return n;
};

describe('the torsos', () => {
  it.each(TORSO_KINDS)('fits a %s between the hips, the shoulders and the neck', (kind) => {
    const b = box(make(kind));
    expect(b.min.y).toBeGreaterThan(-0.04);
    expect(b.min.y).toBeLessThan(0.02);
    expect(b.max.y).toBeGreaterThan(0.56);
    expect(b.max.y).toBeLessThan(0.62);
    // As wide as the shoulders, and the same on both sides.
    expect(b.max.x).toBeCloseTo(-b.min.x, 1);
    expect(b.max.x).toBeLessThan(0.26);
    // Flat enough behind for a pack or a coat.
    expect(b.min.z).toBeGreaterThan(-0.19);
  });

  it.each(TORSO_KINDS)('has more to see on the back of a %s than its bare shape', (kind) => {
    const g = make(kind);
    g.updateMatrixWorld(true);
    // Straight in from behind, over the whole back: more than one stuff is met.
    const seen = new Set<string>();
    for (let x = -0.12; x <= 0.12; x += 0.01)
      for (let y = 0.26; y <= 0.5; y += 0.01) {
        const ray = new THREE.Raycaster(new THREE.Vector3(x, y, -1), new THREE.Vector3(0, 0, 1));
        const [hit] = ray.intersectObject(g, true);
        if (hit) seen.add(((hit.object as THREE.Mesh).material as THREE.Material).uuid);
      }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('is lighter on a phone', () => {
    for (const kind of TORSO_KINDS) {
      const phone = count(make(kind));
      expect(phone, kind).toBeLessThan(count(make(kind, true)) * 0.6);
      expect(phone, kind).toBeLessThan(26000);
    }
  });

  it('takes the place of the chest on a whole robot, whose arms stay as chosen', () => {
    const parts = (torso?: 'drum') => {
      const all: string[] = [];
      const r = rebelRobot('plain', null, { torso, body: 'shield', bare: true }, false);
      r.chest.traverse((o) => {
        if (o.userData.part) all.push(o.userData.part);
      });
      return all;
    };
    expect(parts()).toContain('chest metal');
    expect(parts('drum')).not.toContain('chest metal');
    expect(parts('drum')).toContain('arm metal');
  });
});
