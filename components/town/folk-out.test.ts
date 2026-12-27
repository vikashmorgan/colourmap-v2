import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Soul } from '@/lib/art/town-people';
import { FOLK } from './folk';
import { FolkOut } from './folk-out';

vi.setConfig({ testTimeout: 60_000 });

const soul = (x: number, z: number, who: number, more: Partial<Soul> = {}): Soul => ({
  a: [x, z],
  b: [x, z],
  yaw: 0,
  lag: 0,
  pace: 0,
  who,
  ...more,
});
const far = new THREE.Vector3(0, 3, -90);

describe('the people out in the Rebel town', () => {
  // Two who look alike, the farther one of them at work; one a long way off.
  const souls = [soul(4, 0, 0), soul(8, 0, 0, { does: 'warm' }), soul(70, 0, 1)];
  const [world, plan] = [new THREE.Group(), new THREE.Group()];
  const flat = () => 0;
  const folk = new FolkOut(
    souls,
    { world: (x, z) => [x + 100, z], yaw: 0, floor: flat, plan: flat, size: 1.2 },
    true,
    FOLK,
  );
  const drawn = (i: number) => {
    const m = new THREE.Matrix4();
    for (const { mesh, who } of folk.far)
      if (who.includes(i)) {
        mesh.getMatrixAt(who.indexOf(i), m);
        return m.getMaxScaleOnAxis() > 0;
      }
    throw new Error(`${i} is nowhere`);
  };
  beforeAll(() => {
    for (const k of [0, 1]) folk.build(k, null, (v) => v, { world, plan });
  });

  it('draws each of them once: near in full, else as a small shape', () => {
    folk.draw(1, 1 / 30, [0, 0], far);
    // One body for two people: it goes to the one with something to do.
    expect(folk.bodies.map((b) => b.v.group.visible)).toEqual([true, false]);
    expect(folk.bodies[0].v.group.position.x).toBe(108);
    expect([0, 1, 2].map(drawn)).toEqual([true, false, true]);
  });

  it('hands the body over when you walk on', () => {
    folk.draw(2, 1 / 30, [70, 6], far);
    expect(folk.bodies.map((b) => b.v.group.visible)).toEqual([false, true]);
    expect([0, 1, 2].map(drawn)).toEqual([true, true, false]);
  });

  it('draws nobody who stands before the camera', () => {
    folk.draw(3, 1 / 30, [0, 0], new THREE.Vector3(4, 2, 1));
    expect(drawn(0)).toBe(false);
    folk.draw(3, 1 / 30, [0, 0], new THREE.Vector3(8, 2, 1));
    expect(folk.bodies[0].v.group.visible).toBe(false);
  });

  it('leaves whoever somebody else draws to them', () => {
    folk.draw(3, 1 / 30, [0, 0], far, new Set([1]));
    // The body goes to the other one who looks like that.
    expect(folk.bodies[0].v.group.position.x).toBe(104);
    expect([0, 1, 2].map(drawn)).toEqual([false, false, true]);
  });

  it('tells where everybody is, for the shadows under them', () => {
    expect(folk.draw(4, 1 / 30, [0, 0], far).map(({ at }) => at)).toEqual(souls.map((s) => s.a));
  });
});
