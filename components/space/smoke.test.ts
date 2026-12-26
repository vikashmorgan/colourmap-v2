import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LOOKS, plumes, puffPicture, type Stack } from './smoke';

const stack = (breath: Stack['breath'], r = 2, x = 0): Stack => ({
  at: new THREE.Vector3(x, 50, 7),
  r,
  breath,
});
/** When each puff leaves its pipe, as a share of its life. */
const phases = (m: THREE.Mesh) => {
  const look = m.geometry.getAttribute('aLook');
  return Array.from({ length: look.count }, (_, i) => look.getX(i) % 1).sort((a, b) => a - b);
};
const gaps = (m: THREE.Mesh) => {
  const p = phases(m);
  return p.map((v, i) => (i ? v - p[i - 1] : v + 1 - p[p.length - 1]));
};

describe('factory smoke', () => {
  it('draws every pipe in one piece, each from its own mouth', () => {
    const m = plumes([stack('smoke', 6), stack('trail', 1, 30), stack('puff', 2, 60)]);
    expect(m.userData.plumes).toBe(3);
    const at = m.geometry.getAttribute('aAt');
    expect((m.geometry as THREE.InstancedBufferGeometry).instanceCount).toBe(at.count);
    expect(at.count).toBe(LOOKS.smoke.puffs + LOOKS.trail.puffs + LOOKS.puff.puffs);
    expect(new Set(Array.from({ length: at.count }, (_, i) => at.getX(i)))).toEqual(
      new Set([0, 30, 60]),
    );
  });

  it('sizes what a pipe breathes by the width of its mouth', () => {
    const [thin, fat] = [1, 6].map((r) => plumes([stack('smoke', r)]).geometry);
    for (const k of [0, 1, 2])
      expect(fat.getAttribute('aSize').getComponent(0, k)).toBeCloseTo(
        thin.getAttribute('aSize').getComponent(0, k) * 6,
      );
  });

  it('streams steadily from a chimney, and in beats from a steam pipe', () => {
    const steady = gaps(plumes([stack('smoke')]));
    expect(Math.max(...steady) - Math.min(...steady)).toBeLessThan(0.001);
    const beats = gaps(plumes([stack('puff')]));
    expect(beats.filter((g) => g > 0.15)).toHaveLength(LOOKS.puff.beats);
  });

  it('draws the far pipes first, wherever you look from', () => {
    const m = plumes([stack('trail', 2, 0), stack('smoke', 2, 100), stack('puff', 2, 200)]);
    const at = m.geometry.getAttribute('aAt');
    const pipes = () => [
      ...new Set(Array.from({ length: at.count }, (_, i) => Math.round(at.getX(i)))),
    ];
    const look = (x: number) => {
      const eye = new THREE.PerspectiveCamera();
      eye.position.set(x, 0, 0);
      eye.updateMatrixWorld();
      m.onBeforeRender(
        null as never,
        null as never,
        eye,
        null as never,
        null as never,
        null as never,
      );
    };
    look(-500);
    expect(pipes()).toEqual([200, 100, 0]);
    look(700);
    expect(pipes()).toEqual([0, 100, 200]);
    // Each keeps all its own puffs.
    expect(
      Array.from({ length: at.count }, (_, i) => at.getX(i)).filter((x) => x === 100),
    ).toHaveLength(LOOKS.smoke.puffs);
  });

  it('keeps the page its copy of what is written again as you move', () => {
    const m = plumes([stack('smoke')]);
    for (const k of ['aAt', 'aLook', 'aSize', 'aTone'])
      expect((m.geometry.getAttribute(k) as THREE.BufferAttribute).usage).toBe(
        THREE.DynamicDrawUsage,
      );
  });

  it('shares one small picture of puffs between all factories', () => {
    const map = (m: THREE.Mesh) => (m.material as THREE.ShaderMaterial).uniforms.uPuffs.value;
    expect(map(plumes([stack('steam')]))).toBe(map(plumes([stack('trail')])));
  });

  it('heaps each puff thick in the middle and leaves its edge clear', () => {
    const p = puffPicture();
    const wide = Math.sqrt(p.length / 4);
    const thick = (x: number, y: number) => p[(y * wide + x) * 4 + 3];
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ].map((q) => q.map((v) => (v * wide) / 2))) {
      expect(thick(x + wide / 4, y + wide / 4)).toBeGreaterThan(200);
      for (let i = 0; i < wide / 2; i++) {
        expect(thick(x + i, y)).toBe(0);
        expect(thick(x, y + i)).toBe(0);
      }
    }
  });
});
