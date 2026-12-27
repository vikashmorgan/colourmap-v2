import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GUESTS } from '@/lib/art/jack-lake';
import { skin } from './kit';
import { PEOPLE, Person, personShape } from './people';

const mat = skin(null, false);
const tall = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  const b = g.boundingBox as THREE.Box3;
  return [b.min.y, b.max.y];
};

describe('the people at the party', () => {
  it('are ten grown men and women, each dressed in their own way', () => {
    expect(PEOPLE).toHaveLength(10);
    expect(PEOPLE.some((p) => p.man) && PEOPLE.some((p) => !p.man)).toBe(true);
    const worn = PEOPLE.map((p) => [p.top, p.topColour, p.below, p.belowColour, p.hair].join());
    expect(new Set(worn).size).toBe(10);
    for (const g of GUESTS) if (g.who !== 'robot') expect(PEOPLE[g.who]).toBeDefined();
  });

  it('stand on the floor at a grown height, light enough for a phone', () => {
    for (const look of PEOPLE) {
      const g = personShape(look, 'drink', false);
      const [low, high] = tall(g);
      expect(low).toBeGreaterThan(-0.03);
      expect(low).toBeLessThan(0.03);
      expect(high).toBeGreaterThan(1.7);
      expect(high).toBeLessThan(2.05);
      expect((g.index?.count ?? 0) / 3).toBeLessThan(32_000);
      const bone = g.getAttribute('skinIndex');
      const used = new Set(Array.from({ length: bone.count }, (_, i) => bone.getX(i)));
      expect(used.size).toBe(5);
    }
  }, 60_000);

  it('put both hands up to cheer, one to dance', () => {
    const [cheer, dance, drink] = (['cheer', 'dance', 'drink'] as const).map((d) => {
      const p = personShape(PEOPLE[9], d, false).getAttribute('position');
      let [left, right] = [0, 0];
      for (let i = 0; i < p.count; i++) {
        if (p.getX(i) > 0.2) left = Math.max(left, p.getY(i));
        if (p.getX(i) < -0.2) right = Math.max(right, p.getY(i));
      }
      return [left > 1.7, right > 1.7];
    });
    expect([cheer, dance, drink]).toEqual([
      [true, true],
      [true, false],
      [false, false],
    ]);
  });

  it('dance on the beat, turn their heads to you, and sip', () => {
    const bones = (p: Person) => {
      const out: THREE.Bone[] = [];
      p.group.traverse((o) => {
        if (o instanceof THREE.Bone) out.push(o);
      });
      return out.map((b) => b.rotation.toArray().slice(0, 3) as number[]);
    };
    const dancer = new Person(0, 'dance', mat, false);
    dancer.update(1, null, 0.1);
    const a = bones(dancer);
    dancer.update(1.4, null, 0.1);
    expect(bones(dancer)).not.toEqual(a);

    const turned = (mirror: boolean) => {
      const p = new Person(6, 'drink', mat, false);
      if (mirror) p.mirror();
      for (let i = 0; i < 40; i++) p.update(3, 0.8, 0.1);
      p.group.updateMatrixWorld(true);
      const way = new THREE.Vector3(0, 0, 1);
      let sum = 0;
      p.group.traverse((o) => {
        if (o instanceof THREE.Bone) sum += way.clone().transformDirection(o.matrixWorld).x;
      });
      p.dispose();
      return sum;
    };
    // To the same side, the other way round or not.
    expect(turned(false)).toBeGreaterThan(0.3);
    expect(turned(true)).toBeGreaterThan(0.3);
  });
});
