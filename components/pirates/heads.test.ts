import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BRASS, buildHead, HEADS, type HeadKind, IRON } from './heads';
import { paints } from './paint';

const p = paints(null, false);
const made = new Map(HEADS.map((k) => [k, buildHead(k, p, IRON)]));
const head = (k: HeadKind) => made.get(k) as THREE.Group;
const all = (g: THREE.Group, is: (m: THREE.Mesh) => boolean) => {
  const out: THREE.Mesh[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && is(o)) out.push(o);
  });
  return out;
};
const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);
const lit = (k: HeadKind) => all(head(k), (m) => m.material instanceof THREE.MeshBasicMaterial);
/** Lights on the face, not at the ends of aerials. */
const eyes = (k: HeadKind) => lit(k).filter((m) => box(m).getCenter(new THREE.Vector3()).z > 0.06);

describe('the heads', () => {
  it.each(HEADS)('%s fits any neck and has no broken corner', (k) => {
    const b = box(head(k));
    expect(b.min.y).toBeGreaterThan(-0.15);
    expect(b.min.y).toBeLessThan(-0.1);
    expect(b.max.x).toBeCloseTo(-b.min.x, 1);
    for (const m of all(head(k), () => true))
      expect(m.geometry.attributes.position.array.every((n) => Number.isFinite(n))).toBe(true);
  });

  it('have one round eye in the middle, or none at all behind their glass', () => {
    for (const k of ['cyclops', 'eye'] as const) {
      expect(eyes(k).length).toBeGreaterThan(0);
      for (const e of eyes(k)) expect(box(e).getCenter(new THREE.Vector3()).x).toBeCloseTo(0);
    }
    for (const k of ['visor', 'aerials', 'crown', 'glass', 'mask', 'warlord'] as const)
      expect(eyes(k)).toHaveLength(0);
    const wide = (k: HeadKind) => Math.max(...eyes(k).map((m) => box(m).max.x));
    expect(wide('cyclops')).toBeGreaterThan(wide('eye') * 2);
  });

  it('carry aerials high over the crown, those that have them', () => {
    const tall = (k: HeadKind) => box(head(k)).max.y;
    for (const k of ['aerials', 'crown', 'warlord'] as const)
      expect(tall(k)).toBeGreaterThan(tall('visor') + 0.05);
  });

  it('are painted in brass or in iron', () => {
    const tone = (g: THREE.Group) => {
      const c = all(g, (m) => 'color' in m.geometry.attributes)[0].geometry.attributes.color;
      let [r, b] = [0, 0];
      for (let i = 0; i < c.count; i++) [r, b] = [r + c.getX(i), b + c.getZ(i)];
      return r / b;
    };
    expect(tone(buildHead('visor', p, BRASS))).toBeGreaterThan(tone(head('visor')) * 1.5);
  });
});
