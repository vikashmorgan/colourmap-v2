import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FACE_KINDS, FACES } from './faces';
import { shop, type Tone } from './kit';
import { SKULL_KINDS, SKULLS } from './skulls';
import { TONES } from './tones';

const p = shop(null, false);
const lit = (g: THREE.Group) => {
  let n = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial) n++;
  });
  return n;
};
const put = (
  kind: (typeof FACE_KINDS)[number],
  skull: (typeof SKULL_KINDS)[number],
  t: Tone = TONES.mafia,
) => {
  const g = new THREE.Group();
  const k = SKULLS[skull];
  FACES[kind].more({ p, g, t }, { on: k.whole, y: k.eye, k: k.size });
  return g;
};

describe('the faces', () => {
  it.each(FACE_KINDS)('%s lies on the front of every skull', (kind) => {
    for (const skull of SKULL_KINDS) {
      const box = new THREE.Box3().setFromObject(put(kind, skull), true);
      expect(box.max.z).toBeGreaterThan(0.05);
      expect(box.max.z).toBeLessThan(0.2);
      expect(Math.abs(box.max.x + box.min.x)).toBeLessThan(0.05);
    }
  });

  it('sets two glass eyes far apart, each turned to its own side, none buried in a flat front', () => {
    for (const skull of SKULL_KINDS) {
      const o = put('pair', skull).children;
      expect(o).toHaveLength(2);
      const [l, r] = o;
      expect(r.position.x).toBeGreaterThan(0.03);
      expect(l.position.x).toBeCloseTo(-r.position.x, 3);
      expect(r.rotation.y).toBeCloseTo(-l.rotation.y);
      expect(SKULLS[skull].whole(r.position.x, r.position.y, r.position.z)).toBeGreaterThan(0);
    }
  });

  it("has Tape's light once for one slot, twice for two lines", () => {
    for (const skull of SKULL_KINDS) {
      expect(lit(put('lines', skull))).toBe(2);
    }
    expect(put('three', 'block').children).toHaveLength(3);
    expect(put('lozenge', 'boiler').children).toHaveLength(1);
  });

  it('lays one bar of light across the whole front, dark for those who have no light', () => {
    for (const skull of ['helm', 'rails', 'beamed'] as const) {
      const g = put('neonBar', skull);
      const size = new THREE.Box3().setFromObject(g, true).getSize(new THREE.Vector3());
      expect(size.x).toBeGreaterThan(size.y * 1.5);
      // The tube and the glow round it.
      expect(lit(g)).toBe(2);
      expect(lit(put('neonBar', skull, { ...TONES.mafia, light: null }))).toBe(0);
    }
  });

  it('has two eyes that look straight ahead, and none of the slanted slits', () => {
    for (const skull of SKULL_KINDS) {
      const [l, r] = put('straight', skull).children;
      expect([l.rotation.y, r.rotation.y]).toEqual([0, 0]);
      expect(l.position.x).toBeCloseTo(-r.position.x);
    }
    expect(FACE_KINDS).not.toContain('slits');
  });

  it('rings a black lens with one neon circle or two, all in the light of the robot', () => {
    // Each circle is a tube and the light in the air round it.
    const tubes = { neon: 1, neonDouble: 2, neonPair: 2, neonDoublePair: 4 } as const;
    for (const [kind, n] of Object.entries(tubes))
      for (const skull of SKULL_KINDS)
        expect(lit(put(kind as keyof typeof tubes, skull))).toBe(n * 2);
  });

  it('has no light in it for a robot without one', () => {
    for (const kind of FACE_KINDS) expect(lit(put(kind, 'bell', TONES.pirate as never))).toBe(0);
    expect(lit(put('slot', 'bell'))).toBe(1);
  });
});
