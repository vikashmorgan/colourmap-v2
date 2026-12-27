import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BODY_KINDS, robotChest } from './rebel-body';
import { LOOKS, rebelPlate } from './rebel-robot';
import { buildRebel } from './rebels';
import { stuffs } from './tailor';

const mats = stuffs(null);
const TONES = LOOKS.fin;

function parts(group: THREE.Object3D) {
  const names = new Set<string>();
  group.traverse((o) => {
    if (o.userData.part) names.add(o.userData.part);
  });
  return names;
}

describe('the other chests and arms', () => {
  it('fit under any head: the neck ends where the first chests have it', () => {
    const top = new THREE.Box3().setFromObject(rebelPlate('fin', mats)).max.y;
    for (const kind of BODY_KINDS)
      expect(new THREE.Box3().setFromObject(robotChest(kind, mats, TONES)).max.y).toBeCloseTo(
        top,
        2,
      );
  });

  it('have a narrow waist under a broad chest, but for the one in bands', () => {
    const wide = (kind: (typeof BODY_KINDS)[number], y0: number, y1: number) => {
      let most = 0;
      robotChest(kind, mats, TONES).traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++)
          if (p.getY(i) > y0 && p.getY(i) < y1) most = Math.max(most, Math.abs(p.getX(i)));
      });
      return most;
    };
    for (const kind of ['grille', 'shield'] as const)
      expect(wide(kind, 0.05, 0.15)).toBeLessThan(0.65 * wide(kind, 0.35, 0.45));
    expect(wide('bands', 0.05, 0.15)).toBeGreaterThan(0.7 * wide('bands', 0.35, 0.45));
  });

  it('show the arms: no jacket when bare, sleeves rolled up over them when not', () => {
    for (const body of BODY_KINDS) {
      const bare = buildRebel('robot-tall', null, { body, bare: true });
      expect(parts(bare.group).has('forearm metal')).toBe(true);
      expect(parts(bare.group).has('coat soft')).toBe(false);
      const worn = buildRebel('robot-tall', null, { body });
      const names = parts(worn.group);
      expect(names.has('coat soft')).toBe(true);
      expect(names.has('sleeve soft')).toBe(true);
      expect(names.has('cuff soft')).toBe(false);
      bare.dispose();
      worn.dispose();
    }
  });
});
