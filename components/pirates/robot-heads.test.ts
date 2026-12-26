import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { paints } from './paint';
import { haskHead, tamberHead } from './robot-heads';

const size = (g: THREE.Group) => new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
const lit = (g: THREE.Group) => {
  const out: THREE.Mesh[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial) out.push(o);
  });
  return out;
};

describe("the robots' heads", () => {
  it('gives Hask two slits of fire that look ahead, one on each side', () => {
    const g = haskHead(paints(null, false));
    const eyes = lit(g).map((m) =>
      new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()),
    );
    const ahead = eyes.filter((e) => e.z > 0.05);
    expect(ahead).toHaveLength(2);
    expect(ahead[0].x).toBeCloseTo(-ahead[1].x);
    expect(size(g).y).toBeLessThan(0.4);
  });

  it('gives Tamber one round eye behind the window', () => {
    const g = tamberHead(paints(null, false));
    const rings = lit(g).filter((m) => m.geometry instanceof THREE.TorusGeometry);
    expect(rings).toHaveLength(1);
    expect(rings[0].position.z).toBeGreaterThan(0.08);
    expect(size(g).x).toBeLessThan(0.25);
  });
});
