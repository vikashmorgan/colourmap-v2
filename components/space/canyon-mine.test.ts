import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { CANYON_COURSE, CANYON_GATES, CAVE, onCanyon } from '@/lib/art/space-canyon-land';
import { canyonLight } from './canyon-land';
import { canyonLines, MINE, MINE_NAME, mineView, relight, WORKINGS } from './canyon-mine';

describe('what people built in the canyon', () => {
  const v = mineView();
  const names: string[] = [];
  v.group.traverse((o) => {
    if (typeof o.userData.canyon === 'string') names.push(o.userData.canyon);
  });

  it('has the start, the bridges, stands, workings and the old mine', () => {
    expect(v.group.position.y).toBe(MARS_GROUND);
    for (const n of ['start', 'bridge 1', 'bridge 9', 'stands', 'workings', 'mine', 'posts'])
      expect(names).toContain(n);
    expect(MINE_NAME).toBe('DRY LUCK MINE');
  });

  it('runs bright liquid through the tubes of the mine, and only there', () => {
    let tubes = 0;
    const box = new THREE.Box3();
    v.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !o.userData.pulse) return;
      tubes++;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 97) {
        const { s } = onCanyon(p.getX(i), p.getZ(i));
        expect(s).toBeGreaterThan(CAVE.from - 5);
        expect(s).toBeLessThan(MINE.to + 65);
      }
      box.expandByObject(o);
    });
    expect(tubes).toBeGreaterThan(0);
  });

  it('strings a line of light at every gate but the start, which has its own', () => {
    const gates = canyonLines().map((l) => l.gate);
    expect(new Set(gates).size).toBe(gates.length);
    expect(gates.sort((a, b) => a - b)).toEqual(
      Array.from({ length: CANYON_GATES - 1 }, (_, i) => i + 1),
    );
    for (const next of [-1, 0, 5]) expect(() => v.update(next)).not.toThrow();
  });

  it('keeps the workings out of the cave', () => {
    for (const w of WORKINGS) expect(w.s < CAVE.from || w.s > CAVE.to).toBe(true);
  });
});

describe('the canyon’s light on what stands in it', () => {
  it('lights every corner by its own place, the ones that share a place too', () => {
    const g = new THREE.BufferGeometry();
    const spots: [number, number, number][] = [];
    // More than one turn's worth, each place three times.
    for (let i = 0; i < 2100; i++) {
      const k = (i % 700) % CANYON_COURSE.length;
      spots.push([
        Math.fround(CANYON_COURSE[k][0] + 3),
        (k % 40) + 0.5,
        Math.fround(CANYON_COURSE[k][1]),
      ]);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(spots.flat(), 3));
    g.setAttribute(
      'aBake',
      new THREE.Float32BufferAttribute(new Float32Array(2100 * 4).fill(1), 4),
    );
    relight(new THREE.Mesh(g));
    const bake = g.attributes.aBake;
    for (let i = 0; i < 2100; i += 83) {
      const { s, off } = onCanyon(spots[i][0], spots[i][2]);
      const [sun, sky, warm] = canyonLight(spots[i], s, off, 0);
      expect(bake.getX(i)).toBeCloseTo(Math.min(1.3, 0.12 + sky), 4);
      expect(bake.getY(i)).toBeCloseTo(sun, 4);
      expect(bake.getZ(i)).toBeCloseTo(Math.min(4, 1 + warm * 0.55), 4);
    }
  });
});
