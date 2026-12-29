import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { stuffs } from '@/components/mothership/tailor';
import { HAT_KINDS, putHat, TILTS, type TiltKind } from './hats';
import { type Recipe, robotHead } from './head';
import { cropped, SKULL_KINDS, SKULLS } from './skulls';

const boxOf = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o, true);
const mats = stuffs(null);
const hatOn = (kind: (typeof HAT_KINDS)[number], skull: (typeof SKULL_KINDS)[number]) =>
  putHat(new THREE.Group(), cropped(SKULLS[skull]), kind, mats);
const headed = (r: Partial<Recipe>) =>
  robotHead({ skull: 'block', face: 'lone', ears: 'shell', tone: 'ochre', ...r }, null, false);

describe('a hat on a robot', () => {
  it.each(HAT_KINDS)('"%s" sits over the eye and is wider than the head', (kind) => {
    const hat = hatOn(kind, 'block');
    const box = boxOf(hat);
    expect(box.max.y).toBeGreaterThan(0.15);
    expect(box.max.x).toBeGreaterThan(0.1);
    expect(box.min.x).toBeLessThan(-0.1);
    // In front its brim ends over the middle of the eye.
    let brow = 1;
    const v = new THREE.Vector3();
    hat.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const at = o.geometry.attributes.position;
      for (let i = 0; i < at.count; i++) {
        v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
        if (v.z > 0.1 && Math.abs(v.x) < 0.05) brow = Math.min(brow, v.y);
      }
    });
    expect(brow).toBeGreaterThan(SKULLS.block.eye + 0.02);
  });

  it('is as wide as the head it is on', () => {
    const wide = (skull: (typeof SKULL_KINDS)[number]) => boxOf(hatOn('steel', skull)).max.x;
    expect(wide('hammer')).toBeGreaterThan(wide('block'));
  });

  it.each(SKULL_KINDS)('covers the whole top of the head "%s"', (skull) => {
    // The head is cut off inside the crown, so nothing of it can come through.
    const k = cropped(SKULLS[skull]);
    const hat = boxOf(hatOn('flat', skull));
    expect(k.whole(0, (k.high ?? 0) + 0.01, 0)).toBeGreaterThan(0);
    expect(hat.min.y).toBeLessThan((k.high ?? 0) + 0.005);
    expect(hat.max.y).toBeGreaterThan((k.high ?? 0) + 0.08);
  });

  it('leaves no antenna, no crest and no dome on the head', () => {
    const top = (r: Partial<Recipe>) => {
      const h = headed(r);
      const y = boxOf(h.group).max.y;
      h.dispose();
      return y;
    };
    const hat = top({ hat: 'flat', ears: undefined });
    for (const r of [{}, { tops: ['antennas', 'mast'] }, { glass: 'brain' }] as Partial<Recipe>[])
      expect(top({ ...r, hat: 'flat' })).toBeCloseTo(hat, 5);
    // Without the hat they stand high over it.
    expect(top({ tops: ['mast'] })).toBeGreaterThan(hat);
  });

  it.each(['wings', 'exhaust', 'gears', 'dish'] as const)('has the ears "%s" under it', (ears) => {
    const bare = headed({ hat: 'flat', ears: undefined });
    const h = headed({ hat: 'flat', ears });
    expect(boxOf(h.group).max.y).toBeCloseTo(boxOf(bare.group).max.y, 5);
    // What is the head's own, without the hat, stays under the crown.
    h.group.children.at(-1)?.removeFromParent();
    expect(boxOf(h.group).max.y).toBeLessThan(0.13);
  });
});

describe('how a hat is worn', () => {
  const worn = (tilt?: TiltKind) => {
    const hat = headed({ hat: 'flat', tilt, ears: undefined }).group.children.at(-1);
    if (!hat) throw new Error('no hat');
    const at = (x: number, z: number) => new THREE.Vector3(x, 0, z).applyEuler(hat.rotation).y;
    return { side: at(0.1, 0) - at(-0.1, 0), front: at(0, 0.1) };
  };

  it('is straight unless told, and leans the way it says', () => {
    expect(worn().side).toBeCloseTo(0);
    expect(worn('left').side).toBeGreaterThan(0.04);
    expect(worn('right').side).toBeLessThan(-0.04);
    expect(worn('back').front).toBeGreaterThan(worn().front + 0.015);
  });

  it('never comes further down over the eyes', () => {
    for (const tilt of Object.keys(TILTS) as TiltKind[])
      expect(worn(tilt).front).toBeGreaterThanOrEqual(worn().front - 1e-6);
  });

  it('has the head up inside it on the side that is raised', () => {
    const k = cropped(SKULLS.block, TILTS.left);
    const high = k.high ?? 0;
    expect(k.whole(0.06, high + 0.008, 0)).toBeLessThan(0);
    expect(k.whole(-0.06, high - 0.008, 0)).toBeGreaterThan(0);
  });
});

describe('a head inside something', () => {
  it('has no aerials, on top or on its ears', () => {
    const high = (r: Partial<Recipe>) => boxOf(headed(r).group).max.y;
    const plain = high({ ears: undefined });
    expect(high({ covered: true, tops: ['antennas'] })).toBeCloseTo(plain, 5);
    expect(high({ tops: ['antennas'] })).toBeGreaterThan(plain + 0.1);
  });
});
