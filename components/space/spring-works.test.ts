import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { copperSkin, Forge } from './copper';
import { fires } from './mars-fire';
import {
  burner,
  chimney,
  collar,
  collarSpring,
  drive,
  gear,
  gearRow,
  gearTurns,
  PRESSED,
  ramAt,
  ramFrame,
  ramHead,
  ramSpring,
  teethOf,
} from './spring-works';

const TAU = Math.PI * 2;
const count = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) n += o.geometry.index.count / 3;
  });
  return n;
};

describe('machinery on springs', () => {
  it('presses and lets go, and never leaves the frame', () => {
    const seen = Array.from({ length: 400 }, (_, i) => ramAt(i * 0.1));
    expect(Math.min(...seen)).toBeCloseTo(PRESSED, 2);
    expect(Math.max(...seen)).toBeCloseTo(1, 1);
  });

  it('meshes gears: at every moment a tooth stands in a gap where two touch', () => {
    const radii = [30, 18, 24];
    const at = gearRow(radii);
    expect(at).toEqual([0, 48, 90]);
    for (let t = 0; t < 20; t += 0.37) {
      const turns = gearTurns(radii, drive(t));
      for (let i = 0; i + 1 < radii.length; i++) {
        const [n, m] = [teethOf(radii[i]), teethOf(radii[i + 1])];
        // How far the nearest tooth is from the touching point, in teeth, going up on both.
        const one = ((-turns[i] / TAU) * n) % 1;
        const two = (((turns[i + 1] - Math.PI) / TAU) * m) % 1;
        const gap = (((one - two) % 1) + 1) % 1;
        expect(Math.abs(gap - 0.5)).toBeLessThan(1e-6);
      }
    }
  });

  it('turns neighbours opposite ways, and never back', () => {
    for (let t = 0; t < 14; t += 0.1) expect(drive(t + 0.1)).toBeGreaterThan(drive(t));
    const [a, b] = [gearTurns([30, 18], 0), gearTurns([30, 18], 0.2)];
    expect(b[1]).toBeLessThan(a[1]);
  });

  it('builds every part, plainer from far off', () => {
    const parts: ((f: Forge) => void)[] = [
      (f) => ramFrame(f, 1),
      (f) => ramSpring(f, 1),
      (f) => ramHead(f, 1),
      (f) => gear(f, 30, 8),
      (f) => burner(f, 12),
      (f) => chimney(f, 14, 160),
      (f) => collarSpring(f, 14, 160),
      (f) => collar(f, 14),
    ];
    for (const build of parts) {
      const [fine, plain] = [false, true].map((coarse) => {
        const f = new Forge(coarse);
        build(f);
        return count(f.finish(new THREE.Vector3(0, 1, 0), [], f.spills, copperSkin()));
      });
      expect(fine).toBeGreaterThan(50);
      expect(plain).toBeLessThan(fine);
    }
  });
});

describe('fire', () => {
  it('is one drawing, however many burn', () => {
    const m = fires([
      { at: [0, 0, 0], r: 8, high: 40 },
      { at: [90, 4, 0], r: 5, high: 20, lag: 1 },
    ]);
    const g = m.geometry as THREE.InstancedBufferGeometry;
    expect(m.userData.fires).toBe(2);
    expect(g.instanceCount).toBe(g.attributes.aAt.count);
    expect(g.attributes.aAt.getW(g.instanceCount - 1)).toBe(1);
  });
});
