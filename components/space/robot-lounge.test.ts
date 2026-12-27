import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { nearestSolid, ROOM } from '@/lib/art/lounge';
import { TownMap } from '@/lib/art/town-walk';
import { LOUNGE } from './lounge-light';
import { robotLounge, solids } from './robot-lounge';
import { type Smoke, TownForge } from './town-kit';

const f = new TownForge(
  { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
  { neon: ['#ff9440', 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
);
const smoke: Smoke[] = [];
// Somewhere else, and turned: the door looks toward −z.
f.at(30, 0, 20, Math.PI / 2, () => robotLounge(f, smoke));
const town = new THREE.Group().add(
  f.finish(new THREE.Vector3(0, 1, 0), [], f.spills, new THREE.MeshStandardMaterial()),
  ...f.alive,
);
town.updateMatrixWorld(true);
const lounge = town.getObjectByName('lounge') as THREE.LOD;
/** From the lounge's own plan to the town's. */
const there = (x: number, z: number) => [30 + z, 20 - x] as const;

const map = new TownMap(60, () => 0);
town.traverse((o) => {
  if (!(o instanceof THREE.Mesh) || o.userData.cloth || o.userData.light) return;
  if (f.alive.includes(o) && !o.castShadow) return;
  let p = o.parent;
  while (p && p !== lounge) p = p.parent;
  const { index, attributes } = o.geometry as THREE.BufferGeometry;
  if (index && !p) map.read(attributes.position.array, index.array);
});

describe('the robot lounge', () => {
  it('lets you walk in at the door and up to the table', () => {
    for (let x = 18; x >= 2; x -= 0.5)
      expect(map.nearest(...there(x, 0), 0.7), `at ${x}`).not.toBeNull();
  });

  it('is walled all round but for the door', () => {
    for (let a = 0.3; a < Math.PI * 2 - 0.3; a += 0.05) {
      const at = (r: number) => map.free(...there(Math.cos(a) * r, Math.sin(a) * r));
      expect([10.9, 11.2, 11.5].every(at), `at ${a.toFixed(2)}`).toBe(false);
    }
  });

  it('keeps to the 18 m it was given, and under 14 m high', () => {
    for (const o of town.children) {
      if (o === lounge) continue;
      const g = (o as THREE.Mesh).geometry;
      const at = g?.attributes.position;
      if (!at) continue;
      for (let i = 0; i < at.count; i++) {
        expect(Math.hypot(at.getX(i) - 30, at.getZ(i) - 20)).toBeLessThan(21.5);
        expect(at.getY(i)).toBeLessThan(14);
      }
    }
  });

  it('smokes from its top', () => {
    expect(smoke).toHaveLength(1);
    expect(smoke[0].at.y).toBeGreaterThan(9);
  });

  it('hangs one lamp, and no small ones inside', () => {
    const lamps: string[] = [];
    lounge.traverse((o) => {
      if (o.name === 'lamp') lamps.push(o.name);
      expect(o instanceof THREE.Light).toBe(false);
    });
    expect(lamps).toHaveLength(1);
  });

  it('draws nothing inside from far off', () => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(30, 3, 20);
    camera.updateMatrixWorld();
    lounge.update(camera);
    expect(lounge.levels[0].object.visible).toBe(true);
    camera.position.set(130, 3, 20);
    camera.updateMatrixWorld();
    lounge.update(camera);
    expect(lounge.levels[0].object.visible).toBe(false);
  });

  it('tells the camera how high it may go, in the town’s own plan', () => {
    const roof = lounge.userData.roof as (x: number, z: number) => number;
    expect(roof(...there(14, 0))).toBeLessThan(ROOM.lintel);
    expect(roof(...there(0, 0))).toBeGreaterThan(3);
    expect(roof(...there(-25, 0))).toBe(Number.POSITIVE_INFINITY);
  });

  it('finds its light by where it stands, once it is drawn', () => {
    const things = lounge.getObjectByName('things') as THREE.Mesh;
    things.onBeforeRender(...([] as unknown as Parameters<typeof things.onBeforeRender>));
    expect(LOUNGE.uIn.value).toBe(1);
    const door = new THREE.Vector3(...[there(10, 0)[0], 1, there(10, 0)[1]]);
    door.applyMatrix4(LOUNGE.uRoom.value);
    expect(door.x).toBeCloseTo(10);
    expect(door.z).toBeCloseTo(0);
  });

  it('leaves the light a way down to the middle', () => {
    expect(nearestSolid(solids(), 0, 3, 0)).toBeGreaterThan(1);
  });
});
