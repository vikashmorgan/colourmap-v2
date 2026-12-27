import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Deed } from '@/lib/art/faction-towns';
import { buildRebel } from './rebels';

const DEEDS: Deed[] = ['smoke', 'drink', 'warm', 'stir', 'mend'];
const held = (g: THREE.Object3D, deed: Deed) => {
  const all: THREE.Object3D[] = [];
  g.traverse((o) => o.userData.part === `held ${deed}` && all.push(o));
  return all;
};
const where = (o: THREE.Object3D) =>
  new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());

describe('what they do with their hands', () => {
  const r = buildRebel('robot-lone', null, { poncho: 'beige', hands: true }, false);
  const at = (deed: Deed, t: number) => {
    r.update(t, 0);
    r.act(deed, t);
    r.group.updateMatrixWorld(true);
  };

  it.each(DEEDS)('%s: the thing is held in front of them, in a hand', (deed) => {
    for (const t of [0, 1.3, 2.6, 5]) {
      at(deed, t);
      const things = held(r.group, deed);
      expect(things.length).toBe(deed === 'warm' ? 0 : 2);
      const hands: THREE.Vector3[] = [];
      r.group.traverse((o) => o.userData.part === 'hand metal' && hands.push(where(o)));
      expect(hands).toHaveLength(2);
      for (const o of things) {
        const near = Math.min(...hands.map((h) => h.distanceTo(where(o))));
        expect(near, `${deed} at ${t}`).toBeLessThan(0.75);
        expect(where(o).z).toBeGreaterThan(0);
      }
    }
  });

  it('brings a cup up to the mouth and down again', () => {
    const y = (t: number) => {
      at('drink', t);
      return where(held(r.group, 'drink')[0]).y;
    };
    expect(y(2.7)).toBeGreaterThan(y(0) + 0.4);
    expect(y(8)).toBeCloseTo(y(0), 1);
  });

  it('rests the free hand on the hip, but lets it hang under a poncho', () => {
    const low = (poncho?: 'beige') => {
      const one = buildRebel('robot-lone', null, { poncho, hands: true }, false);
      one.update(1, 0);
      one.act('drink', 1);
      one.group.updateMatrixWorld(true);
      const hands: THREE.Vector3[] = [];
      one.group.traverse((o) => o.userData.part === 'hand metal' && hands.push(where(o)));
      one.dispose();
      return Math.min(...hands.map((h) => h.y));
    };
    expect(low('beige')).toBeLessThan(low() - 0.1);
  });

  it('puts the thing away when they stop', () => {
    at('stir', 1);
    r.act(null, 2);
    expect(held(r.group, 'stir')).toEqual([]);
  });
});
