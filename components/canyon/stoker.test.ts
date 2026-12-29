import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bend, buildStoker, KNOCK, knockAt, PACE, stepOf } from './stoker';
import { BONES, FLUE } from './stoker-parts';

describe('how Stoker moves', () => {
  it('keeps a foot on the ground going back as fast as he goes forward', () => {
    const [a, b] = [stepOf(0.1), stepOf(0.2)];
    expect(a.y).toBe(0);
    // One tenth of a double step of 1.25 s.
    expect(a.z - b.z).toBeCloseTo(PACE * 0.125);
    expect(stepOf(0.8).y).toBeGreaterThan(0.1);
    expect(stepOf(0.9999).z).toBeCloseTo(stepOf(0).z, 2);
  });

  it('bends a limb without stretching a bone', () => {
    const [a, b] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.1, 0.6, 0.1)];
    const k = bend(a, b, 0.3, 0.35, new THREE.Vector3(0, 0, 1), new THREE.Vector3());
    expect(k.distanceTo(a)).toBeCloseTo(0.3);
    expect(k.distanceTo(b)).toBeCloseTo(0.35);
    expect(k.z).toBeGreaterThan(0.1);
  });

  it('raps on his lid now and then, and the steam comes loose after it', () => {
    expect(knockAt(1.05)).toMatchObject({ up: 1, loose: 0 });
    expect(knockAt(1.4).loose).toBeGreaterThan(0.9);
    expect(knockAt(KNOCK - 1).up).toBe(0);
    expect(knockAt(KNOCK + 1.05).hit).toBeCloseTo(1);
  });
});

describe('Stoker', () => {
  const s = buildStoker(null, false);
  const box = () => {
    s.group.updateMatrixWorld(true);
    const all = new THREE.Box3();
    s.group.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o.material instanceof THREE.ShaderMaterial))
        all.expandByObject(o);
    });
    return all;
  };

  it('stands on the ground, about two metres tall, light enough for a phone', () => {
    const b = box();
    expect(Math.abs(b.min.y)).toBeLessThan(0.02);
    expect(b.max.y).toBeGreaterThan(1.9);
    expect(b.max.y).toBeLessThan(2.4);
    let n = 0;
    s.group.traverse((o) => {
      if (o instanceof THREE.Mesh) n += (o.geometry.index?.count ?? 0) / 3;
    });
    expect(n).toBeLessThan(150000);
    expect(FLUE.y).toBeGreaterThan(1);
  });

  it('never leaves the ground nor sinks into it, standing or walking', () => {
    for (const walk of [0, 0.5, 1])
      for (let t = 0; t < 2.5; t += 0.21) {
        s.update(t, walk);
        const low = box().min.y;
        expect(low).toBeGreaterThan(-0.09);
        expect(low).toBeLessThan(0.03);
      }
  });

  it('is never pulled apart: his legs always reach his hips', () => {
    expect(BONES.thigh + BONES.shank).toBeGreaterThan(0.6);
    for (let t = 0; t < 1.3; t += 0.05) {
      s.update(t, 1);
      s.group.traverse((o) => {
        expect(Number.isFinite(o.position.x + o.quaternion.x)).toBe(true);
      });
    }
  });

  it('turns to look, and lets go of everything', () => {
    s.update(3, 0, 0.8);
    const eye = new THREE.Vector3();
    s.steam.points.parent?.getWorldDirection(eye);
    expect(eye.x).toBeGreaterThan(0.5);
    s.dispose();
  });
});
