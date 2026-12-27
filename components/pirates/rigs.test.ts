import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from '@/components/mothership/cowboy';
import { stuffs } from '@/components/mothership/tailor';
import { RIGS, Scrap, wearRig } from './rigs';

describe.each(RIGS)('the %s body', (kind) => {
  it('has a chest, two arms and a fist at the end of each', () => {
    const b = bones();
    const fists = wearRig(kind, b, stuffs(null));
    const has = (o: THREE.Object3D) => o.getObjectsByProperty('type', 'Mesh').length;
    expect(has(b.chest)).toBeGreaterThan(0);
    for (const arm of b.arms) expect(has(arm.group)).toBeGreaterThan(1);
    b.root.updateMatrixWorld(true);
    const [left, right] = fists.map((f) => f.getWorldPosition(new THREE.Vector3()));
    expect(left.x).toBeGreaterThan(0.1);
    expect(right.x).toBeCloseTo(-left.x, 2);
  });
});

it('gives old metal more than one colour, and marks each part', () => {
  const g = new THREE.Group();
  new Scrap()
    .add('metal', new THREE.SphereGeometry(0.2), '#808080')
    .add('metal', new THREE.SphereGeometry(0.1), '#808080')
    .into(g, stuffs(null), 'ball');
  const { color, part } = (g.children[0] as THREE.Mesh).geometry.attributes;
  expect(new Set(Array.from(color.array, (c) => c.toFixed(2))).size).toBeGreaterThan(5);
  expect(new Set(part.array)).toEqual(new Set([1, 2]));
});
