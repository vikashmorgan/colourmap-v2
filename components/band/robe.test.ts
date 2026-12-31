import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LIMBS } from '@/components/tower/robots';
import { musician } from './players';

const man = musician('afro', null, 0.4);
const still = { level: 0, lift: 0, sway: 0, turn: 0, dip: 0, tap: 0, swing: 0 };
const sheet = man.skirts?.mesh as THREE.Mesh;
const points = () => {
  const p = sheet.geometry.attributes.position;
  return Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i));
};
/** The middle of the hem, behind him, and how far to the side of his hips it is. */
const trails = () => {
  const row = points().filter((_, i) => sheet.geometry.attributes.aRest.getY(i) < -0.9);
  expect(row.length).toBeGreaterThan(10);
  return row[Math.floor(row.length / 2)].x - man.robot.bones[0].position.x;
};

describe('the skirts of his gown', () => {
  it('reach from his waist to his ankles, and never into the floor', () => {
    for (const s of [
      still,
      { ...still, dip: 1, lift: 1 },
      { ...still, dip: 1, lift: -1, sway: 1 },
    ]) {
      man.play({ t: 1, ...s });
      const y = points().map((p) => p.y);
      expect(Math.max(...y)).toBeGreaterThan(0.75);
      expect(Math.min(...y)).toBeLessThan(0.25);
      expect(Math.min(...y)).toBeGreaterThan(0.03);
    }
  });

  it('are open in front', () => {
    man.play({ t: 1, ...still });
    for (const p of points())
      expect(p.z > 0.1 && Math.abs(p.x) < 0.08, `${p.toArray()}`).toBe(false);
  });

  it('go round his legs and not through them', () => {
    for (const sway of [-1, 0, 1]) {
      man.play({ t: 1, ...still, sway, dip: 1 });
      for (const i of [6, 9]) {
        const [knee, foot] = [1, 2].map((k) => man.robot.bones[LIMBS + i + k].position);
        const shin = new THREE.Line3(knee, foot);
        for (const p of points())
          if (p.y > 0.06)
            expect(
              shin.closestPointToPoint(p, true, new THREE.Vector3()).distanceTo(p),
            ).toBeGreaterThan(0.09);
      }
    }
  });

  it('stay behind when he starts to one side, and hang still again in the end', () => {
    man.play({ t: 1, ...still });
    const start = trails();
    for (let i = 1; i <= 6; i++) man.play({ ...still, t: 1 + i * 0.03, sway: i / 6 });
    expect(trails()).toBeLessThan(start - 0.02);
    man.play({ t: 9, ...still });
    expect(trails()).toBeCloseTo(start, 1);
  });

  it('are kept whole and on their own in the club', () => {
    expect(sheet.userData.moves).toBe(true);
  });
});
