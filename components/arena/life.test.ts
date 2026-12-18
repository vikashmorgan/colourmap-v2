import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { CodeRain, Crowd, plaque, Storm } from './life';

const stone = new THREE.MeshStandardMaterial();

describe('Crowd', () => {
  it('fills the stands but leaves the gates clear', () => {
    const open = new Crowd(16, [], 1.6, stone);
    const gated = new Crowd(16, [0, Math.PI / 2, Math.PI], 1.6, stone);
    expect(open.size).toBeGreaterThan(200);
    expect(gated.size).toBeLessThan(open.size);
  });

  it('gets up on a roar and calms down after', () => {
    const c = new Crowd(16, [], 1.6, stone);
    c.roar(0.4);
    c.roar(0.9);
    c.roar(0.2);
    expect(c.cheer).toBe(0.9);
    c.update(1, 1);
    expect(c.cheer).toBeCloseTo(0.55);
    for (let i = 0; i < 10; i++) c.update(2 + i, 1);
    expect(c.cheer).toBe(0);
  });
});

describe('Storm', () => {
  it('blows up toward its target and shows only while blowing', () => {
    const s = new Storm(50);
    const at = new THREE.Vector3();
    s.update(0.1, at);
    expect(s.points.visible).toBe(false);
    s.target = 1;
    for (let i = 0; i < 120; i++) s.update(1 / 20, at);
    expect(s.level).toBeGreaterThan(0.9);
    expect(s.points.visible).toBe(true);
  });
});

describe('CodeRain', () => {
  it('falls while the Matrix is on and fades when it is off', () => {
    const r = new CodeRain(40);
    const at = new THREE.Vector3();
    for (let i = 0; i < 30; i++) r.update(1 / 20, true, at);
    expect(r.level).toBeGreaterThan(0.9);
    expect(r.points.visible).toBe(true);
    for (let i = 0; i < 60; i++) r.update(1 / 20, false, at);
    expect(r.points.visible).toBe(false);
  });
});

describe('plaque', () => {
  it('carries DELTA CLASH on both faces', () => {
    const p = plaque(6, 1.4, stone);
    const faces = p.children.filter((c) => c.name === 'deltaClash');
    expect(faces).toHaveLength(2);
    expect(faces[0].position.z).toBeGreaterThan(0);
    expect(faces[1].position.z).toBeLessThan(0);
  });
});
