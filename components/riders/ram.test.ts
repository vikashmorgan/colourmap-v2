import { expect, it } from 'vitest';
import { horn, ram } from './ram';

it('curls a horn on each side, out and away from his face', () => {
  for (const side of [1, -1]) {
    const [root, tip] = [horn(side, 0), horn(side, 1)];
    expect(tip.x * side).toBeGreaterThan(root.x * side + 0.1);
    const behind = Math.min(...Array.from({ length: 20 }, (_, i) => horn(side, i / 19).z));
    expect(behind).toBeLessThan(-0.1);
    expect(tip.z).toBeGreaterThan(0);
  }
  expect(horn(1, 0.4).x).toBeCloseTo(-horn(-1, 0.4).x);
});

it('has a head of his own, and no lamp in it', () => {
  const head = ram.own?.head(null, false);
  expect(head?.group.children.length).toBeGreaterThan(0);
  expect(ram.own?.tone.light).toBeNull();
});
