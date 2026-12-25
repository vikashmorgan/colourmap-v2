import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { TEMPLE } from '@/lib/art/jungle-land';
import { SHADE_LAYER } from './jungle-air';
import {
  hangingCrystal,
  jungleStone,
  moving,
  skins,
  stoneSkin,
  superClock,
  Yard,
} from './jungle-stone';

describe('the old stone of the jungle', () => {
  it('lays stone and beats copper side by side, both throwing shade in the mist', () => {
    const y = new Yard();
    y.at(10, 0, 0, 0, () => {
      y.stone.box([20, 20, 20], [0, 0, 0], 'sand');
      y.copper.box([20, 20, 20], [0, 20, 0], 'copper');
    });
    const { group } = y.finish();
    const box = new THREE.Box3().setFromObject(group);
    expect(box.getCenter(new THREE.Vector3()).x).toBeCloseTo(10);
    let n = 0;
    group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      n++;
      expect(o.layers.isEnabled(SHADE_LAYER)).toBe(true);
      expect(o.material.userData.mist).toBe(true);
    });
    expect(n).toBe(2);
    expect(skins().stone).toBe(skins().stone);
  });

  it('stands in the desert air too, with the same laid blocks', () => {
    const m = stoneSkin('desert');
    expect(m.userData.air).toBe(true);
    expect(m.userData.mist).toBeUndefined();
    const { vertexShader, fragmentShader } = THREE.ShaderLib.standard;
    const s = { vertexShader, fragmentShader, uniforms: {} };
    m.onBeforeCompile(s as never, {} as never);
    expect(s.vertexShader).toContain('vPlate = uv;');
    expect(s.fragmentShader).toContain('marsAir(');
    expect(s.fragmentShader).not.toContain('jungleAir(');
  });

  it('turns: the super clock has circles in circles that move against each other', () => {
    const clock = superClock();
    const turns = () => {
      const out: number[] = [];
      clock.group.traverse((o) => out.push(...o.quaternion.toArray()));
      return out;
    };
    clock.update(0);
    const a = turns();
    clock.update(7);
    expect(turns()).not.toEqual(a);
    expect(clock.group.userData.wheels).toBeGreaterThan(3);
    const m = moving(
      (f) => f.box([9, 9, 9], [0, 0, 0], 'copper'),
      (g, t) => {
        g.position.y = t;
      },
    );
    m.move(m.g, 3);
    expect(m.g.position.y).toBe(3);
  });

  it('keeps the time of the ring planet: its inner rings lie flat on the full hour', () => {
    const clock = superClock();
    const lying = () =>
      clock.group.children.filter((o) => Math.abs(Math.abs(o.quaternion.w) - 1) < 1e-6).length;
    vi.useFakeTimers();
    vi.setSystemTime(3600_000 * 500_000);
    clock.update(100);
    const home = lying();
    vi.setSystemTime(3600_000 * 500_000 + 1000_000);
    clock.update(100);
    vi.useRealTimers();
    expect(home - lying()).toBe(3);
  });

  it('floats a crystal that never leaves its place by much', () => {
    const c = hangingCrystal(20, 4);
    for (let t = 0; t < 60; t += 3) {
      c.update(t);
      expect(
        new THREE.Box3().setFromObject(c.group).getCenter(new THREE.Vector3()).length(),
      ).toBeLessThan(25);
    }
  });

  it('builds the clock temple over its own floor', () => {
    const s = jungleStone();
    s.update(3);
    expect(s.spills.length).toBeGreaterThan(10);
    const box = new THREE.Box3().setFromObject(s.group);
    expect(box.containsPoint(new THREE.Vector3(TEMPLE.x, TEMPLE.y + 60, TEMPLE.z))).toBe(true);
  });
});
