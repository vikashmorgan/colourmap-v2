import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { lift, neck, open, PONCHOS } from './rebel-poncho';
import { buildRebel } from './rebels';

const cloth = (r: ReturnType<typeof buildRebel>) => {
  let m: THREE.SkinnedMesh | undefined;
  r.group.traverse((o) => {
    if (o.userData.part === 'poncho weave') m = o as THREE.SkinnedMesh;
  });
  if (!m) throw new Error('no poncho');
  return m;
};

describe('the Rebels’ poncho', () => {
  it('is mostly plain: only one of them has a band, and each has a hole', () => {
    const all = Object.values(PONCHOS);
    expect(all.filter((p) => 'band' in p)).toHaveLength(1);
    for (const p of all) expect(p.holes.length).toBeGreaterThan(0);
  });

  it('is open where the arms come out in front, and nowhere behind or at the shoulders', () => {
    for (const u of [0.1, 0.9]) {
      expect(open(u, 0.9)).toBe(true);
      expect(open(u, 0.3)).toBe(false);
    }
    for (const u of [0, 0.25, 0.5, 0.75]) expect(open(u, 0.9)).toBe(false);
  });

  it('can be whole, without slits: then it is shorter over the arms, which come out under it', () => {
    const worn = (whole: boolean) =>
      cloth(
        buildRebel('robot-lone', null, { cloak: { ...PONCHOS.sand, whole }, bare: false }, false),
      );
    const [slit, whole] = [worn(false), worn(true)];
    expect(slit.userData.open(0.1, 0.9)).toBe(true);
    expect(whole.userData.open(0.1, 0.9)).toBe(false);
    /** How low its hem hangs at the side, over an arm. */
    const hem = (m: THREE.SkinnedMesh) => {
      const at = m.geometry.attributes.position;
      let low = 1;
      for (let i = 0; i < at.count; i++) if (at.getX(i) > 0.33) low = Math.min(low, at.getY(i));
      return low;
    };
    expect(hem(whole)).toBeGreaterThan(hem(slit) + 0.03);
  });

  it('hangs on behind when an arm goes forward in a whole one, and opens in front', () => {
    const r = buildRebel(
      'robot-lone',
      null,
      { cloak: { ...PONCHOS.sand, whole: true }, bare: false },
      false,
    );
    const m = cloth(r);
    const rest = m.geometry.attributes.position;
    const at = () => {
      r.group.updateMatrixWorld(true);
      return Array.from({ length: rest.count }, (_, i) =>
        m.getVertexPosition(i, new THREE.Vector3()),
      );
    };
    r.update(0, 0);
    const still = at();
    r.aim(1);
    const moved = at().map((p, i) => p.distanceTo(still[i]));
    const most = (side: number) =>
      Math.max(...moved.filter((_, i) => rest.getZ(i) * side > 0.12 && rest.getY(i) > 0.1));
    expect(most(1)).toBeGreaterThan(0.2);
    expect(most(-1)).toBeLessThan(most(1) * 0.6);
  });

  it('has a V at the neck in front, the same on both sides, and none behind', () => {
    expect(neck(0)).toBeGreaterThan(0.25);
    expect(neck(1)).toBe(neck(0));
    expect(neck(0.08)).toBeLessThan(neck(0.04));
    expect(neck(0.92)).toBeCloseTo(neck(0.08));
    for (const u of [0.25, 0.5, 0.75]) expect(neck(u)).toBe(0);
  });

  it('goes with the arm at its sides and with the chest in the middle', () => {
    expect(lift(0, 0.4)).toBe(0);
    expect(lift(0.36, 0.4)).toBeGreaterThan(0.6);
    expect(lift(0.36, 0.4)).toBe(lift(-0.36, 0.4));
  });

  it('is lifted by the arm that lifts, and is cheaper on a phone', () => {
    const r = buildRebel('robot-lone', null, { poncho: 'sand' }, false);
    const m = cloth(r);
    const at = () => {
      r.group.updateMatrixWorld(true);
      return Array.from({ length: m.geometry.attributes.position.count }, (_, i) =>
        m.getVertexPosition(i, new THREE.Vector3()),
      );
    };
    r.update(0, 0);
    const still = at();
    r.act('warm', 0);
    expect(Math.max(...at().map((p, i) => p.distanceTo(still[i])))).toBeGreaterThan(0.05);
    const fine = buildRebel('robot-lone', null, { poncho: 'sand' }, true);
    expect(m.geometry.attributes.position.count).toBeLessThan(
      cloth(fine).geometry.attributes.position.count / 2,
    );
    r.dispose();
    fine.dispose();
  });
});
