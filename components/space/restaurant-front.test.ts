import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { restaurantFront } from './restaurant-front';
import { sheetSkin, TownForge, V } from './town-kit';

const make = () =>
  new TownForge(
    { sand: '#cdb893', copper: '#8a5636', burnt: '#4a2c20', iron: '#15110f' },
    { neon: ['#ff5a1c', 1.6], window: ['#ffa04a', 0.95], deep: ['#c8501e', 0.55] },
  );
const [WIDE, HIGH] = [32, 5.8];
const metal = make();
const wood = make();
const points: THREE.Vector3[] = [];
let triangles = 0;

beforeAll(() => {
  restaurantFront(metal, wood, WIDE, HIGH);
  for (const f of [metal, wood])
    f.finish(V(0.3, 0.8, 0.2), [], metal.spills, sheetSkin('front-test', '1.0, 0.5, 0.2')).traverse(
      (o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++)
          points.push(new THREE.Vector3().fromBufferAttribute(p, i));
        triangles += (o.geometry.index?.count ?? p.count) / 3;
      },
    );
});

describe("the restaurant's front", () => {
  it('stays in its own house', () => {
    const box = new THREE.Box3().setFromPoints(points);
    expect(box.min.z).toBeGreaterThanOrEqual(-WIDE / 2);
    expect(box.max.z).toBeLessThanOrEqual(WIDE / 2);
    expect(box.min.x).toBeGreaterThan(-2);
    expect(box.max.y).toBeLessThanOrEqual(HIGH + 0.01);
  });

  it('leaves the pavement free where somebody walks in', () => {
    const inTheWay = points.filter((p) => p.x > 1.2 && p.y < 4);
    expect(inTheWay).toHaveLength(0);
    const beforeDoor = points.filter(
      (p) => p.x > 0.95 && p.y > 0.2 && p.y < 4 && Math.abs(p.z) < 1.7,
    );
    expect(beforeDoor).toHaveLength(0);
  });

  it('is lit low: a lamp over the door brighter than the two windows', () => {
    expect(metal.spills).toHaveLength(3);
    const [a, b, door] = metal.spills;
    expect(door.power).toBeGreaterThan(Math.max(a.power, b.power));
    expect(door.at.z).toBeCloseTo(0);
  });

  it('is light enough for a phone', () => {
    expect(triangles).toBeLessThan(6000);
  });
});
