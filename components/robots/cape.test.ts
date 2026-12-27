import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from '@/components/mothership/cowboy';
import { stuffs } from '@/components/mothership/tailor';
import { Cape } from './cape';
import { shop } from './kit';
import { TONES } from './tones';

const LONG = 1.1;
/** Somebody with a plain box for a chest, in a cape. */
function worn() {
  const body = bones();
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.55, 0.3));
  trunk.position.y = 0.275;
  body.chest.add(trunk);
  const site = { p: shop(null, false), t: TONES.rebel };
  const cape = new Cape(site, body, { base: '#5a2a26' }, stuffs(null).weave, LONG);
  const point = (i: number) =>
    new THREE.Vector3().fromBufferAttribute(cape.mesh.geometry.attributes.position, i);
  const all = () =>
    Array.from({ length: cape.mesh.geometry.attributes.position.count }, (_, i) => point(i));
  const blow = (secs: number, wind: number, spin = 0) => {
    for (let t = 0; t < secs; t += 1 / 60) cape.go(1 / 60, { wind, spin });
  };
  /** The middle of its hem. */
  const hem = () => {
    const last = all().slice(-31);
    return last.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(last.length);
  };
  return { body, cape, all, blow, hem };
}

describe('a cape', () => {
  it('hangs behind its owner from the shoulders, and does not stretch', () => {
    const { all, blow, hem } = worn();
    blow(3, 0);
    const top = all()[15];
    expect(top.y).toBeGreaterThan(1.4);
    expect(top.distanceTo(hem())).toBeLessThan(LONG * 1.15);
    expect(top.y - hem().y).toBeGreaterThan(LONG * 0.8);
    for (const p of all()) {
      expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
      expect(p.y).toBeGreaterThan(0);
    }
  });

  it('keeps out of the back', () => {
    const { body, all, blow } = worn();
    blow(2, 3);
    body.root.updateWorldMatrix(true, true);
    const waist = body.hips.position.y;
    const inside = all().filter(
      (p) => p.y > waist + 0.02 && p.y < waist + 0.5 && Math.abs(p.x) < 0.2 && p.z > -0.15,
    );
    expect(inside).toHaveLength(0);
  });

  it('streams further back the harder it blows, and never lies quite still', () => {
    const { hem, blow } = worn();
    blow(3, 0);
    const calm = hem().z;
    blow(3, 4);
    const windy = hem();
    expect(windy.z).toBeLessThan(calm - 0.15);
    blow(0.5, 4);
    expect(hem().distanceTo(windy)).toBeGreaterThan(0.004);
  });

  it('stays behind when its owner turns', () => {
    const { hem, blow } = worn();
    blow(2, 1);
    const before = hem().x;
    blow(0.3, 1, 0.08);
    expect(Math.abs(hem().x - before)).toBeGreaterThan(0.1);
  });

  it('is pushed out by a leg that goes back', () => {
    const { body, hem, blow } = worn();
    blow(2, 0);
    const before = hem().z;
    for (const leg of body.legs) leg.group.rotation.x = 0.9;
    blow(1, 0);
    expect(hem().z).toBeLessThan(before - 0.1);
  });
});
