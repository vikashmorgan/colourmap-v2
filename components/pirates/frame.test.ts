import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { V } from '@/components/dali/solids';
import { frame, hand, type Look, rest } from './frame';
import { paints } from './paint';

const p = paints(null, false);
const look: Look = {
  plate: '#7d746c',
  under: '#3b3532',
  glow: '#ff3a14',
  feet: [
    [-0.2, 0.09, 0.1],
    [0.2, 0.09, 0],
  ],
  turn: [-0.3, 0.4],
  cloth: p.metal('#1a1614', 0.3, 0.55),
  boot: '#2a2422',
  belt: 'buckle',
  trim: '#8d8278',
};
const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);

describe('what a pirate stands on', () => {
  it('puts both boots on the floor and a chest over the legs', () => {
    const { legs, top } = frame(p, look);
    expect(box(legs).min.y).toBeCloseTo(0, 1);
    expect(box(legs).max.y).toBeGreaterThan(0.9);
    expect(box(top).max.y).toBeGreaterThan(1.6);
  });

  it('puts a breastplate on, and no light on the chest', () => {
    const front = (chest?: Look['chest']) => {
      const { top, m } = frame(p, { ...look, chest });
      expect(top.children.some((o) => (o as THREE.Mesh).material === m.glow)).toBe(false);
      return top.children.length;
    };
    expect(front('cuirass')).toBeGreaterThan(front());
  });

  it('says where the hips, knees and ankles are', () => {
    for (const [hip, knee, ankle] of frame(p, look).lines) {
      expect(hip.y).toBeGreaterThan(knee.y);
      expect(knee.y).toBeGreaterThan(ankle.y);
    }
  });

  it('hangs an open hand under the wrist, and closes a fist where it is told', () => {
    const g = new THREE.Group();
    const wrist = V(0.4, 1, 0);
    rest(g, p, p.metal('#111111', 0, 1), -1, wrist, V(0.35, 1.3, 0), V(-1, 0, 0));
    expect(box(g).min.y).toBeLessThan(0.9);
    const f = new THREE.Group();
    const m = { plate: look.cloth, dark: look.cloth, glow: look.cloth };
    hand(f, m, 1, V(0, 1, 0), V(0, 1, 0), V(0, 1, -0.08));
    expect(box(f).getCenter(V(0, 0, 0)).y).toBeCloseTo(1, 1);
  });
});
