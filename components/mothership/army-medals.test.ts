import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { armyCoat } from './army-coats';
import { MEDAL_KINDS } from './army-medals';
import { bones } from './cowboy';
import { stuffs } from './tailor';

function jacket(medals: boolean, fine = false) {
  const b = bones();
  const paint = new THREE.MeshStandardMaterial();
  armyCoat(b.chest, b.arms, stuffs(null), paint, { kind: 'parade', medals }, fine);
  b.root.updateMatrixWorld(true);
  const waist = b.chest.getWorldPosition(new THREE.Vector3()).y;
  let triangles = 0;
  b.chest.traverse((o) => {
    if (o instanceof THREE.Mesh) triangles += o.geometry.index.count / 3;
  });
  /** How far forward the jacket comes at this place. */
  const front = (x: number, y: number) =>
    new THREE.Raycaster(
      new THREE.Vector3(x, waist + y, 3),
      new THREE.Vector3(0, 0, -1),
    ).intersectObject(b.chest, true)[0]?.point.z ?? 0;
  return { front, triangles };
}

describe('the medals', () => {
  it('are of five kinds made up for this world', () => {
    expect([...MEDAL_KINDS].sort()).toEqual(['gear', 'picks', 'planet', 'rocket', 'star']);
  });

  // Asked 2026-12-29: "they don't need all those medals on the left … when I look".
  it('hang on one side only, the right as you look at him, on the cloth and not in it', () => {
    const [bare, full] = [jacket(false), jacket(true)];
    const places = Array.from({ length: 24 }, (_, i) => [
      (i % 2 ? 1 : -1) * (0.14 + (i % 4 > 1 ? 0.05 : 0)),
      0.2 + Math.floor(i / 4) * 0.045,
    ]);
    const on = (side: number) =>
      places.filter(([x, y]) => x * side > 0 && full.front(x, y) > bare.front(x, y)).length;
    expect(on(1)).toBeGreaterThanOrEqual(5);
    expect(on(-1)).toBe(0);
    for (const [x, y] of places) expect(full.front(x, y) - bare.front(x, y)).toBeLessThan(0.05);
  });

  it('are only on a jacket that asks for them, and simpler on a phone', () => {
    expect(jacket(true).triangles).not.toBe(jacket(false).triangles);
    expect(jacket(true).triangles).toBeLessThan(jacket(true, true).triangles / 1.5);
  });
});
