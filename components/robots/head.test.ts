import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { lonePart, robotHead } from './head';
import { bar } from './kit';
import { SKULL_KINDS } from './skulls';

const count = (g: THREE.Group) => {
  let [pieces, triangles] = [0, 0];
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    pieces++;
    triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3;
  });
  return { pieces, triangles };
};
const width = (g: THREE.Group) => new THREE.Box3().setFromObject(g, true);

describe('a short head', () => {
  const size = (skull: (typeof SKULL_KINDS)[number], short: boolean) => {
    const made = robotHead(
      { skull, face: 'lone', jaw: 'teeth', tone: 'yellow', short },
      null,
      false,
    );
    const box = new THREE.Box3().setFromObject(made.group, true);
    made.dispose();
    return box;
  };

  it.each(SKULL_KINDS)('%s loses its lower part, and still reaches the neck', (skull) => {
    const [full, small] = [size(skull, false), size(skull, true)];
    const high = (b: THREE.Box3) => b.max.y - b.min.y;
    expect(high(small)).toBeLessThan(high(full) * 0.9);
    expect(small.min.y).toBeLessThan(-0.06);
    expect(small.max.y).toBeLessThan(full.max.y);
  });
});

describe('a robot head', () => {
  it('turns its gears, and nothing else', () => {
    const h = robotHead(
      { skull: 'bell', face: 'lone', ears: 'gears', tone: 'pirate' },
      null,
      false,
    );
    const wheels = h.group.children.length;
    const before: number[] = [];
    h.group.traverse((o) => before.push(o.rotation.z));
    h.update(1);
    const after: number[] = [];
    h.group.traverse((o) => after.push(o.rotation.z));
    expect(after.filter((z, i) => z !== before[i])).toHaveLength(6);
    expect(h.group.children).toHaveLength(wheels);
    h.dispose();
  });

  it('can wear one ear, or two that differ', () => {
    const one = width(
      robotHead({ skull: 'bell', face: 'glass', ears: [null, 'drum'], tone: 'rebel' }, null, false)
        .group,
    );
    expect(one.max.x).toBeGreaterThan(0.13);
    expect(one.min.x).toBeGreaterThan(-0.1);
    const two = width(
      robotHead(
        { skull: 'bell', face: 'glass', ears: ['drum', 'cups'], tone: 'rebel' },
        null,
        false,
      ).group,
    );
    expect(two.min.x).toBeLessThan(-0.13);
  });

  it('has ears as big as it is told', () => {
    const at = (earSize: number) =>
      width(
        robotHead(
          { skull: 'bell', face: 'glass', ears: 'speaker', earSize, tone: 'rebel' },
          null,
          false,
        ).group,
      ).max.x;
    expect(at(1.4)).toBeGreaterThan(at(1));
  });

  it('takes any part it can have, all at once', () => {
    const h = robotHead(
      {
        skull: 'cage',
        face: 'specs',
        ears: 'orbit',
        jaw: 'mic',
        neck: 'spine',
        tops: ['antennas', 'halo'],
        tone: 'detective',
      },
      null,
      false,
    );
    expect(count(h.group).pieces).toBeGreaterThan(5);
  });

  it('shows one part on its own', () => {
    const h = lonePart((s) => bar(s, s.g, 0.05, 0, 0.1, s.p.black()), 'mafia', null, false);
    expect(count(h.group).pieces).toBe(1);
  });
});
