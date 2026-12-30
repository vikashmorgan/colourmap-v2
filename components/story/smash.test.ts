import { describe, expect, it } from 'vitest';
import { Clouds, PIECES, Pieces, PUFFS } from './smash';

const run = (secs: number, step: (dt: number) => void) => {
  for (let t = 0; t < secs; t += 0.05) step(0.05);
};

describe('smoke and sand', () => {
  it('goes up, falls back if it is sand, and is gone', () => {
    const c = new Clouds();
    c.add('sand', [0, 0, 0], [0, 10, 0], [1, 4], 2);
    c.add('soot', [0, 0, 0], [0, 1, 0], [1, 4], 2);
    const high = (i: number) => c.mesh.geometry.attributes.aAt.getY(i);
    run(1.8, (dt) => c.update(dt));
    expect(c.mesh.visible).toBe(true);
    const sand = high(0);
    expect(high(1)).toBeGreaterThan(1);
    run(0.1, (dt) => c.update(dt));
    expect(high(0)).toBeLessThan(sand);
    run(0.5, (dt) => c.update(dt));
    expect([c.alive, c.mesh.visible]).toEqual([0, false]);
    c.dispose();
  });

  it('never has more puffs than it can draw', () => {
    const c = new Clouds();
    for (let i = 0; i < PUFFS + 20; i++) c.add('soot', [i, 0, 0], [0, 0, 0], [1, 1], 5);
    c.update(0.05);
    expect(c.mesh.geometry.instanceCount).toBe(PUFFS);
    c.dispose();
  });
});

describe('the pieces', () => {
  it('fly, bounce, and stay lying on the sand', () => {
    const p = new Pieces(() => 3);
    p.throw([0, 5, 0], 12, [20, 4, 0], 20);
    run(0.4, (dt) => p.update(dt));
    expect(p.list.some((x) => !x.lies)).toBe(true);
    run(12, (dt) => p.update(dt));
    expect(p.list.every((x) => x.lies && Math.abs(x.pos.y - 3.1) < 0.01)).toBe(true);
    expect(p.mesh.count).toBe(12);
    p.throw([0, 5, 0], PIECES * 2, [0, 0, 0], 5);
    expect(p.list).toHaveLength(PIECES);
    p.dispose();
  });
});
