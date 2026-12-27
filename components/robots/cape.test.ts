import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from '@/components/mothership/cowboy';
import { stuffs } from '@/components/mothership/tailor';
import { buildCape, CAPES, type CapeKind, type Weather } from './cape';
import { shop } from './kit';
import { TONES } from './tones';

const LONG = CAPES.cape.long;
/** Somebody with a plain box for a chest, in a cape. */
function worn(kind: CapeKind = 'cape') {
  const body = bones();
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.55, 0.3));
  trunk.position.y = 0.275;
  body.chest.add(trunk);
  const site = { p: shop(null, false), t: TONES.rebel };
  const cape = buildCape(kind, site, body, { base: '#5a2a26' }, stuffs(null).weave);
  const point = (i: number) =>
    new THREE.Vector3().fromBufferAttribute(cape.mesh.geometry.attributes.position, i);
  const all = () =>
    Array.from({ length: cape.mesh.geometry.attributes.position.count }, (_, i) => point(i));
  const blow = (secs: number, wind: number, spin = 0, floor?: Weather['floor']) => {
    for (let t = 0; t < secs; t += 1 / 60) cape.go(1 / 60, { wind, spin, floor });
  };
  /** The middle of its hem. */
  const hem = () => {
    const last = all().slice(-31);
    return last.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(last.length);
  };
  return { body, cape, all, blow, hem };
}

describe.each(Object.keys(CAPES) as CapeKind[])('the kind "%s"', (kind) => {
  it('stays whole and off the ground while it blows, turns and is walked in', () => {
    const { body, all, blow, cape } = worn(kind);
    blow(1.5, 4);
    const calm = all();
    body.legs[0].group.rotation.x = 0.6;
    body.legs[1].group.rotation.x = -0.6;
    blow(0.5, 4, 0.1);
    const moved = all();
    for (const p of moved) {
      expect(p.length()).toBeLessThan(3);
      expect(p.y).toBeGreaterThanOrEqual(0.029);
    }
    // It moves, and its shape is its own.
    expect(moved.some((p, i) => p.distanceTo(calm[i]) > 0.05)).toBe(true);
    expect(cape.mesh.geometry.index?.count).toBeGreaterThan(3500);
    const material = cape.mesh.material as THREE.Material;
    expect(material.customProgramCacheKey()).toContain(String(CAPES[kind].long));
  });
});

describe('a cape', () => {
  it('lies on what its owner rides, where that is told', () => {
    const { all, blow } = worn();
    blow(2, 0, 0, (_, z) => (z < -0.2 ? 0.9 : 0.6));
    for (const p of all()) expect(p.y).toBeGreaterThanOrEqual(p.z < -0.21 ? 0.89 : 0.59);
  });

  it('opens where it is slit, and hangs over one shoulder', () => {
    const cloth = (kind: CapeKind) => worn(kind);
    const [whole, split] = [cloth('cape'), cloth('splitcape')];
    const faces = (c: ReturnType<typeof worn>) => c.cape.mesh.geometry.index?.count ?? 0;
    expect(faces(split)).toBeLessThan(faces(whole));
    // The halves swing: the widest they part in two seconds of a light wind.
    const gap = (c: ReturnType<typeof worn>) => {
      let most = 0;
      for (let i = 0; i < 120; i++) {
        c.blow(1 / 60, 1);
        const hem = c.all().slice(-31);
        most = Math.max(most, hem[15].distanceTo(hem[16]));
      }
      return most;
    };
    expect(gap(split)).toBeGreaterThan(gap(whole) * 2);
    const top = cloth('sidecape').all().slice(0, 31);
    expect(top[0].x).toBeGreaterThan(-0.12);
    expect(top[30].x).toBeGreaterThan(0.2);
  });

  it('has a hood on the shoulders only where it should', () => {
    const hood = (kind: CapeKind) => worn(kind).body.chest.getObjectByName('hood');
    expect(hood('hoodcape')).toBeTruthy();
    expect(hood('cape')).toBeUndefined();
  });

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
