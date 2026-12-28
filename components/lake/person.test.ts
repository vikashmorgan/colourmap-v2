import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BOATS, GUESTS } from '@/lib/art/jack-lake';
import { CYBORGS } from './cyborgs';
import { skin } from './kit';
import { PEOPLE } from './people';
import { Person } from './person';

const mat = skin(null, false);

describe('one of the party', () => {
  it('is somebody for every number in the party and the boats, all six new women among them', () => {
    const numbers = [...GUESTS.map((g) => g.who), ...BOATS.flatMap((b) => b.guests)].filter(
      (w) => w !== 'robot',
    );
    for (const n of numbers) expect(n).toBeLessThan(PEOPLE.length + CYBORGS.length);
    for (let i = 0; i < CYBORGS.length; i++) expect(numbers).toContain(PEOPLE.length + i);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it('moves a woman of cyborgs.ts on the same five bones', () => {
    const p = new Person(PEOPLE.length + 4, 'talk', mat, false);
    p.update(1, 0.5, 0.1);
    let bones = 0;
    p.group.traverse((o) => {
      if (o instanceof THREE.Bone) bones++;
    });
    expect(bones).toBe(5);
    p.dispose();
  });

  it('has a gesture for each of the new women: each moves the head or the glass in its own way', () => {
    const pose = (deed: 'hair' | 'laugh' | 'turn' | 'toast' | 'drink') => {
      const p = new Person(PEOPLE.length, deed, mat, false);
      // The moment at which every gesture is at its fullest.
      p.update(3.5 + 13.963 * 2 - PEOPLE.length * 1.7, 0, 0.1);
      const bones: THREE.Bone[] = [];
      p.group.traverse((o) => {
        if (o instanceof THREE.Bone) bones.push(o);
      });
      const [, , head, , right] = bones.sort((a, b) => a.id - b.id);
      return { head: head.rotation, right: right.rotation };
    };
    const calm = pose('drink');
    expect(pose('hair').head.z).toBeLessThan(calm.head.z - 0.1);
    expect(pose('laugh').head.x).toBeLessThan(calm.head.x - 0.1);
    expect(pose('turn').head.y).toBeGreaterThan(calm.head.y + 0.4);
    expect(pose('toast').right.x).toBeLessThan(-0.4);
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
