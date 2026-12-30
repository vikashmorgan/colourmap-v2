import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FoeMarks, markAt } from './foe-marks';

describe('the arrow over somebody you have to take down', () => {
  it('stands over a head you see, pointing down at it', () => {
    expect(markAt({ x: 0.3, y: 0.1 }, false)).toEqual({ x: 0.3, y: 0.1, turn: 0 });
  });

  it('waits at the edge you have to turn to, pointing outward', () => {
    expect(markAt({ x: 3, y: 0 }, false)).toMatchObject({ x: 0.9, turn: Math.PI / 2 });
    expect(markAt({ x: -3, y: 0 }, false)).toMatchObject({ x: -0.9, turn: -Math.PI / 2 });
    // Behind you left and right are the other way round.
    expect(markAt({ x: 0.2, y: 0 }, true).x).toBe(-0.9);
  });

  it('shows one for each, hung before the eye', () => {
    const camera = new THREE.PerspectiveCamera(50, 0.5);
    const marks = new FoeMarks();
    marks.update(camera, [new THREE.Vector3(0, 0, -10), new THREE.Vector3(0, 0, 10)], 900);
    const [a, b, c] = marks.group.children;
    expect([a.visible, b.visible, c.visible]).toEqual([true, true, false]);
    expect(a.position.x).toBeCloseTo(0);
    expect(a.position.z).toBeCloseTo(-1);
    expect(Math.abs(b.position.x)).toBeGreaterThan(0.1);
    marks.update(camera, [], 900);
    expect(marks.group.children.some((m) => m.visible)).toBe(false);
    marks.dispose();
  });
});
