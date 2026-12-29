import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Framing, type Head, mouthOf, type ShotName, shotOf, shoulderShot } from './framing';

const NAMES: ShotName[] = [
  'rise',
  'close',
  'collar',
  'under',
  'wide',
  'palm',
  'point',
  'low',
  'two',
  'beyond',
];
/** Anywhere in the world, turned anyhow; you stand before him, or kneel. */
const him: Head = { at: new THREE.Vector3(40, 12.12, -30) };
const stands: Head = { at: new THREE.Vector3(41.7, 12, -28.4) };
const kneels: Head = { at: new THREE.Vector3(41.7, 11.2, -28.4) };
const [W, H] = [1280, 720];
const cam = () => new THREE.PerspectiveCamera(40, W / H, 0.1, 500);

describe('the camera of a talk', () => {
  it('has his face in the picture in every view, where it leaves room for his words', () => {
    for (const name of NAMES)
      for (const you of [stands, kneels])
        for (const [w, h] of [
          [W, H],
          [390, 844],
        ]) {
          const c = cam();
          const f = new Framing(c);
          const shot = shotOf(name, him, you, 4, w < h);
          f.update(1 / 60, shot, him, you, false, w, h);
          const m = mouthOf(c, him, w, h);
          expect(m?.x, name).toBeCloseTo((shot.face?.[0] ?? 0) * w, 0);
          expect(m?.y, name).toBeCloseTo((shot.face?.[1] ?? 0) * h, 0);
          expect(m?.r, name).toBeGreaterThan(10);
        }
  });

  it('comes up from his boots', () => {
    const [first, then] = [0, 4].map((s) => shotOf('rise', him, stands, s, false));
    expect(first.at.y).toBeLessThan(then.at.y - 0.5);
    expect(first.face).toBeUndefined();
  });

  it('is as big as he is', () => {
    const far = (size: number) =>
      shotOf('close', { ...him, size }, stands, 0, false).at.distanceTo(him.at);
    expect(far(2)).toBeCloseTo(far(1) * 2);
  });

  it('looks past your shoulder while you choose, up at him when you kneel', () => {
    const c = cam();
    const f = new Framing(c);
    const shot = shotOf('close', him, kneels, 3, false);
    f.update(1 / 60, shot, him, kneels, false, W, H);
    for (let i = 0; i < 90; i++) f.update(1 / 60, shot, him, kneels, true, W, H);
    const o = shoulderShot(him, kneels, false);
    expect(c.position.distanceTo(o.at)).toBeLessThan(0.001);
    // Behind you, and under his eyes.
    expect(c.position.distanceTo(him.at)).toBeGreaterThan(kneels.at.distanceTo(him.at));
    expect(c.position.y).toBeLessThan(him.at.y);
    // The next beat is a cut back to him.
    f.cut();
    f.update(1 / 60, shot, him, kneels, false, W, H);
    expect(c.position.distanceTo(shot.at)).toBeLessThan(0.001);
  });

  it('gives the camera back as it was', () => {
    const c = cam();
    const f = new Framing(c);
    f.update(1 / 60, shotOf('low', him, stands, 1, false), him, stands, false, W, H);
    expect(c.view?.enabled).toBe(true);
    f.leave();
    expect(c.view?.enabled).toBe(false);
  });

  it('knows no face behind it, and stands even where two heads are over each other', () => {
    const c = cam();
    c.position.set(0, 0, 0);
    c.updateMatrixWorld();
    expect(mouthOf(c, { at: new THREE.Vector3(0, 0, 5) }, W, H)).toBeNull();
    expect(shotOf('close', him, him, 0, false).at.toArray().every(Number.isFinite)).toBe(true);
  });
});
