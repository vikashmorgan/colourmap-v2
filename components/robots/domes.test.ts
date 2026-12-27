import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DOME_KINDS } from './domes';
import { robotHead } from './head';
import { SKULL_KINDS } from './skulls';

const boxOf = (made: ReturnType<typeof robotHead>) => {
  const box = new THREE.Box3().setFromObject(made.group, true);
  made.dispose();
  return box;
};
const clear = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && (o.material as THREE.Material).transparent) n++;
  });
  return n;
};
const head = { face: 'slot', tone: 'yellow' } as const;

describe('the glass domes', () => {
  it.each(SKULL_KINDS)('stand on %s, over its eyes, on a big head and on a small one', (skull) => {
    for (const short of [false, true]) {
      const made = robotHead({ ...head, skull, short, glass: 'empty' }, null, false);
      expect(clear(made.group)).toBeGreaterThan(0);
      const box = boxOf(made);
      expect(box.max.y - box.min.y).toBeGreaterThan(0.12);
      expect(box.max.y).toBeLessThan(0.24);
    }
  });

  it.each(DOME_KINDS)('%s: whoever is in it stays under the glass', (glass) => {
    for (const skull of ['block', 'hammer', 'boiler'] as const) {
      const [a, b] = [glass, 'empty' as const].map((q) =>
        boxOf(robotHead({ ...head, skull, glass: q }, null, false)),
      );
      expect(a.max.y).toBeLessThanOrEqual(b.max.y + 0.001);
      expect(a.max.x).toBeCloseTo(b.max.x, 3);
    }
  });

  it('take the place of what else would stand on top', () => {
    const plain = boxOf(robotHead({ ...head, skull: 'block', glass: 'empty' }, null, false));
    const brushed = boxOf(
      robotHead({ ...head, skull: 'block', glass: 'empty', tops: ['mast'] }, null, false),
    );
    expect(brushed.max.y).toBeCloseTo(plain.max.y);
  });
});
