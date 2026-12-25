import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LIGHT, Rings, Sparks, Streaks, Sweep, TRAIL_LIFE, Trail } from './light';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** A blade held out, swung round by `a`. */
const blade = (a: number) => [v(0, 1, 0), v(Math.sin(a) * 2, 1, Math.cos(a) * 2)] as const;

describe('the light of a blade fight', () => {
  it('is warm: never more blue than red', () => {
    for (const c of Object.values(LIGHT)) expect(c.b).toBeLessThan(c.r * 0.4);
  });

  it('draws as many lines as it is given, up to its most', () => {
    const s = new Streaks(3);
    for (let i = 0; i < 5; i++) s.add(v(), v(1), 0.1, LIGHT.mine);
    s.add(v(), v(1), 0.1, LIGHT.mine, 0);
    expect(s.count).toBe(3);
    s.flush();
    s.clear();
    expect(s.count).toBe(0);
  });

  it('draws a blade as a solid thing that covers what is behind it, a glow as added light', () => {
    const blade = new Streaks(2, true).mesh.material as THREE.ShaderMaterial;
    const glow = new Streaks(2).mesh.material as THREE.ShaderMaterial;
    expect(glow.blending).toBe(THREE.AdditiveBlending);
    expect(blade.blending).toBe(THREE.CustomBlending);
    expect(blade.blendDst).toBe(THREE.OneMinusSrcAlphaFactor);
  });

  it('leaves a trail behind a fast cut and lets it go', () => {
    const t = new Trail(LIGHT.mine);
    for (let i = 0; i < 8; i++) t.push(...blade(i * 0.25), 1 / 60, true);
    expect(t.mesh.visible).toBe(true);
    const k = t.mesh.geometry.getAttribute('aK');
    expect(Math.max(...Array.from(k.array))).toBeGreaterThan(0.5);
    for (let s = 0; s < TRAIL_LIFE + 0.1; s += 1 / 60) t.push(...blade(1.75), 1 / 60, true);
    expect(t.mesh.visible).toBe(false);
  });

  it('leaves nothing behind a blade that is only carried', () => {
    const t = new Trail(LIGHT.mine);
    for (let i = 0; i < 8; i++) t.push(...blade(i * 0.25), 1 / 60, false);
    expect(Math.max(...Array.from(t.mesh.geometry.getAttribute('aK').array))).toBe(0);
    t.reset();
    expect(t.mesh.visible).toBe(false);
  });

  it('hangs a whole cut in the air, and nothing for a twitch', () => {
    const s = new Sweep();
    s.start();
    s.add(...blade(0));
    expect(s.sheet(v(0, 1, 0), LIGHT.mine)).toBeNull();
    for (let i = 1; i < 10; i++) s.add(...blade(i * 0.2));
    const m = s.sheet(v(0, 1, 0), LIGHT.mine);
    expect(m?.position.y).toBe(1);
    expect(m?.geometry.getAttribute('position').count).toBeGreaterThan(50);
  });

  it('throws sparks that fall, bounce and die, and burns the floor a while', () => {
    const s = new Sparks(50, () => 0.6);
    const into = new Streaks(80);
    s.burst(v(0, 1, 0), 60, 9, null);
    expect(s.count).toBe(50);
    s.scar(v(), v(1));
    s.draw(1 / 60, into);
    expect(into.count).toBeGreaterThan(50);
    for (let i = 0; i < 200; i++) {
      into.clear();
      s.draw(1 / 60, into);
    }
    expect(s.count).toBe(0);
    expect(into.count).toBe(0);
  });

  it('opens rings and puts them away', () => {
    const r = new Rings(2);
    r.open(v(), LIGHT.mine, 0.2, 3, 0.4);
    r.update(0.1);
    expect(r.group.children.some((c) => c.visible)).toBe(true);
    for (let i = 0; i < 60; i++) r.update(1 / 60);
    expect(r.group.children.every((c) => !c.visible)).toBe(true);
  });
});
