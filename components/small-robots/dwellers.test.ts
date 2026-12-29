import { expect, it } from 'vitest';
import { RING } from '@/lib/art/small-dwellers';
import type { Vec2 } from '@/lib/art/small-follow';
import { DEFAULT_SMALL } from '@/lib/art/small-robots';
import { type Dwellers, mineDwellers } from './dwellers';

const run = (d: Dwellers, secs: number, near: Vec2[], won?: Parameters<Dwellers['step']>[2]) => {
  for (let t = 0; t < secs; t += 1 / 20) d.step(1 / 20, near, won);
};
const out = (d: Dwellers) => d.group.children.map((o) => Math.hypot(o.position.x, o.position.z));

it('keeps them on the steps while you fight, fewer on a phone', () => {
  let i = 0;
  const d = mineDwellers(DEFAULT_SMALL, false, () => (i++ * 0.37) % 1);
  expect(d.group.children).toHaveLength(5);
  run(d, 12, [[0, 0]]);
  for (const r of out(d)) {
    expect(r).toBeGreaterThan(RING.from - 1.2);
    expect(r).toBeLessThan(RING.to + 1);
  }
  d.dispose();
  const few = mineDwellers(DEFAULT_SMALL, true);
  expect(few.group.children).toHaveLength(3);
  few.dispose();
});

it('sends one of them down to you when the fight is won', () => {
  const d = mineDwellers(DEFAULT_SMALL, true);
  const you = { pos: [2, 3] as Vec2, yaw: 0, speed: 0 };
  run(d, 1, [you.pos]);
  run(d, 12, [you.pos], you);
  const [friend, ...others] = d.group.children;
  expect(Math.hypot(friend.position.x - 2, friend.position.z - 3)).toBeLessThan(3);
  for (const o of others) expect(Math.hypot(o.position.x, o.position.z)).toBeGreaterThan(15);
  d.dispose();
});
