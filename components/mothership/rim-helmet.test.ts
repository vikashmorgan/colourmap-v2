import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { rimHelmet } from './rim-helmet';

const build = () => {
  const mats = {
    chrome: new THREE.MeshBasicMaterial(),
    dark: new THREE.MeshBasicMaterial(),
    glass: new THREE.MeshBasicMaterial(),
    glow: new THREE.MeshBasicMaterial(),
  };
  const g = rimHelmet(mats);
  g.updateMatrixWorld(true);
  const part = (name: string) => g.children.filter((c) => c.userData.part === name) as THREE.Mesh[];
  return { g, mats, part };
};
const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);

describe('the neon rim helmet', () => {
  it('has a black glass face at the front, framed by a line of light', () => {
    const { mats, part } = build();
    const [visor] = part('visor');
    const [rim] = part('rim');
    expect(visor.material).toBe(mats.glass);
    expect(rim.material).toBe(mats.glow);
    expect(box(visor).min.z).toBeGreaterThan(0);
    // Seen face on, the line runs all the way round the glass.
    const [line, glass] = [box(rim), box(visor)];
    for (const axis of ['x', 'y'] as const) {
      expect(line.min[axis]).toBeLessThan(glass.min[axis]);
      expect(line.max[axis]).toBeGreaterThan(glass.max[axis]);
    }
  });

  it('turns the glass outward, so it is seen from the front', () => {
    const { part } = build();
    const hit = new THREE.Raycaster(
      new THREE.Vector3(0.05, 0.05, 2),
      new THREE.Vector3(0, 0, -1),
    ).intersectObject(part('visor')[0]);
    expect(hit).toHaveLength(1);
  });

  it('stays chrome from behind, with only a thin line of light low at the nape', () => {
    const { g, mats, part } = build();
    const from = (y: number) =>
      new THREE.Raycaster(
        new THREE.Vector3(0.01, y, -2),
        new THREE.Vector3(0, 0, 1),
      ).intersectObject(g)[0].object as THREE.Mesh;
    for (const y of [0.2, 0.1, 0, -0.08]) expect(from(y).material).toBe(mats.chrome);
    const nape = box(part('nape')[0]);
    expect(nape.max.z).toBeLessThan(0);
    expect(nape.max.y).toBeLessThan(-0.1);
    expect(nape.max.y - nape.min.y).toBeLessThan(0.04);
  });

  it('is the same on both sides', () => {
    const { g, part } = build();
    expect(part('ear')).toHaveLength(2);
    const b = box(g);
    expect(b.max.x + b.min.x).toBeCloseTo(0, 2);
  });
});
