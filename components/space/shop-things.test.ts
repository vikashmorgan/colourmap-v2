import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { AIR } from './mars-air';
import {
  type CameraSpot,
  cameraShape,
  cameras,
  fanShape,
  fans,
  follow,
  propeller,
  putSpare,
  spareArm,
  spareHead,
  word,
  wordWidth,
} from './shop-things';
import { sheetSkin, TownForge, V } from './town-kit';

const forge = () =>
  new TownForge(
    { sand: '#b3a695', copper: '#241d1a', burnt: '#30231e', iron: '#171210' },
    { neon: ['#ff4020', 1], window: ['#ffb060', 1], deep: ['#8a1408', 1] },
  );
const sizeOf = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  return g.boundingBox as THREE.Box3;
};
const builtBox = (f: TownForge) =>
  new THREE.Box3().setFromObject(f.finish(V(0, 1, 0), [], [], sheetSkin('test', '1.0, 0.5, 0.2')));
const at = (m: THREE.InstancedMesh, i: number) => {
  const o = new THREE.Matrix4();
  m.getMatrixAt(i, o);
  return o;
};
const drawFrom = (m: THREE.InstancedMesh, eye: THREE.Vector3, t: number) => {
  const camera = new THREE.PerspectiveCamera();
  camera.position.copy(eye);
  camera.updateMatrixWorld();
  AIR.uAirT.value = t;
  m.onBeforeRender(
    null as never,
    null as never,
    camera,
    null as never,
    null as never,
    null as never,
  );
};

describe('what the electronics shop sells', () => {
  it('fans: a metre from the middle to the tips, and always turning', () => {
    const box = sizeOf(fanShape());
    expect(box.max.y).toBeGreaterThan(0.95);
    expect(box.max.y).toBeLessThan(1.05);
    const m = fans([{ at: V(1, 2, 3), way: V(0, 0, 1), r: 2, speed: 1 }]);
    drawFrom(m, V(0, 0, 0), 0);
    const [a, p] = [at(m, 0), new THREE.Vector3()];
    drawFrom(m, V(0, 0, 0), 0.5);
    const b = at(m, 0);
    expect(a.equals(b)).toBe(false);
    expect(p.setFromMatrixPosition(b).toArray()).toEqual([1, 2, 3]);
    // It turns about the way it faces.
    const nose = (o: THREE.Matrix4) => V(1, 0, 0).transformDirection(o);
    expect(nose(a).z).toBeCloseTo(1, 5);
    expect(nose(b).z).toBeCloseTo(1, 5);
  });

  const spot: CameraSpot = { at: V(0, 2, 0), yaw: 0, size: 1 };

  it('cameras look at whoever is near, and at nobody far off or behind them', () => {
    expect(follow(spot, V(0, 2, 5))).toEqual([0, -0]);
    expect(follow(spot, V(5, 2, 5))[0]).toBeCloseTo(Math.PI / 4, 5);
    expect(follow(spot, V(-5, 2, 5))[0]).toBeCloseTo(-Math.PI / 4, 5);
    expect(follow(spot, V(0, 1, 5))[1]).toBeGreaterThan(0);
    expect(follow(spot, V(20, 2, 40))).toEqual([0, 0]);
    expect(follow(spot, V(0.5, 2, -6))).toEqual([0, 0]);
    // No farther round than its legs let it.
    expect(follow(spot, V(6, 2, -1))[0]).toBeLessThan(1.3);
  });

  it('cameras turn there slowly, not at once', () => {
    const m = cameras([spot]);
    const eye = V(5, 2, 5);
    const aside = () => {
      const d = V(0, 0, 1).transformDirection(at(m, 0));
      return Math.atan2(d.x, d.z);
    };
    drawFrom(m, eye, 100);
    expect(aside()).toBeCloseTo(0, 5);
    drawFrom(m, eye, 100.05);
    expect(aside()).toBeGreaterThan(0.01);
    expect(aside()).toBeLessThan(0.3);
    for (let i = 1; i < 100; i++) drawFrom(m, eye, 100 + i * 0.1);
    expect(aside()).toBeCloseTo(Math.PI / 4, 2);
    AIR.uAirT.value = 0;
  });

  it('a film camera has its glass in front', () => {
    const box = sizeOf(cameraShape());
    expect(box.max.z).toBeGreaterThan(0.6);
    expect(box.max.z).toBeGreaterThan(-box.min.z);
  });

  it('robot heads stand on their own jaw, light enough to have a row of them', () => {
    const s = spareHead(27, 0.012);
    const box = sizeOf(s.shape);
    expect(box.min.y).toBeCloseTo(0, 5);
    expect(box.max.y).toBeGreaterThan(0.4);
    expect((s.shape.index?.count ?? 0) / 3).toBeLessThan(14000);
    expect(s.colour).toHaveLength(s.shape.attributes.position.count * 3);
    expect(() => spareHead(999, 0.012)).toThrow('999');
  });

  it('robot arms hang down from the elbow', () => {
    const f = forge();
    const s = spareArm(1, 0.3, '#8a5f3d', '#b9a482');
    const box = sizeOf(s.shape);
    expect(box.min.y).toBeLessThan(-0.7);
    expect(box.max.y).toBeLessThan(0.3);
    putSpare(f, s);
    expect(builtBox(f).min.y).toBeCloseTo(box.min.y, 3);
  });

  it('a propeller is as long as asked, both blades together', () => {
    const f = forge();
    propeller(f, 1.7);
    const box = builtBox(f);
    expect(box.max.y - box.min.y).toBeGreaterThan(3);
    expect(box.max.y - box.min.y).toBeLessThan(3.6);
  });

  it('letters stand in the middle, as wide as they say', () => {
    const f = forge();
    word(f, 'DEAD AIR', 0.5, 0, 2);
    const box = builtBox(f);
    expect(box.max.z - box.min.z).toBeCloseTo(wordWidth('DEAD AIR') * 0.5, 1);
    expect((box.max.z + box.min.z) / 2).toBeCloseTo(0, 1);
    expect((box.max.y + box.min.y) / 2).toBeCloseTo(2, 1);
  });
});
