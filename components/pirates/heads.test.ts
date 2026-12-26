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

  it('are dark behind their glass, all but the one with the big lit eye', () => {
    for (const k of HEADS) expect(eyes(k).length > 0).toBe(k === 'eye');
    for (const e of eyes('eye')) expect(box(e).getCenter(new THREE.Vector3()).x).toBeCloseTo(0);
    // "The eye is too small": its light alone is now wider than that whole eye was.
    expect(Math.max(...eyes('eye').map((m) => box(m).max.x))).toBeGreaterThan(0.0245);
  });

  it('carry aerials high over the crown, those that have them', () => {
    const tall = (k: HeadKind) => box(head(k)).max.y;
    for (const k of ['aerials', 'crown', 'warlord'] as const)
      expect(tall(k)).toBeGreaterThan(tall('visor') + 0.05);
  });

  it('leave the middle of the crown bare for a brush, when asked', () => {
    for (const k of ['marshal', 'regent'] as const) {
      const bare = box(buildHead(k, p, BRASS, false)).max.y;
      expect(bare).toBeLessThan(box(head(k)).max.y - 0.008);
      expect(bare).toBeLessThan(0.148);
    }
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
