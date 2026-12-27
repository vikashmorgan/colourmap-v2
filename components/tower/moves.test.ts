import { describe, expect, it } from 'vitest';
import { type FoeKind, fighter } from '@/lib/art/blade-duel';
import { blowOf, RIFLE } from '@/lib/art/tower-fight';
import { between, doing, KEYS, REST, strideOf, walking } from './moves';
import type { TowerRobotKind } from './robots';

const doingAt = (kind: TowerRobotKind, act: string, t: number) =>
  doing(kind, { ...fighter(1, kind as FoeKind, [0, 0], 0), act: act as never, t });

describe('how the robots move', () => {
  it('goes from one pose to another in a straight line, and changes neither', () => {
    const { ready, aim } = KEYS.lookout;
    const was = ready.hips.y;
    expect(between(ready, aim, 0.5).hips.y).toBeCloseTo((ready.hips.y + aim.hips.y) / 2);
    expect(ready.hips.y).toBe(was);
  });

  it('has the rifle at the cheek by the time it shoots, and level', () => {
    const p = doingAt('lookout', 'aim', RIFLE.aim * 0.8);
    expect(p.hands[0].grip?.z).toBeGreaterThan(0.95);
  });

  it('strikes when the rules say the blow lands', () => {
    const { at } = blowOf('furnace');
    expect(doingAt('furnace', 'snap', at * 0.8).hands[1].at.y).toBeGreaterThan(1.7);
    expect(doingAt('furnace', 'snap', at).hands[1].at.y).toBeLessThan(0.7);
  });

  it.each([
    'lookout',
    'climber',
    'furnace',
    'operator',
  ] as const)('%s walks: one foot down at a time, back where it was after two steps', (kind) => {
    expect(strideOf(kind)).toBeGreaterThan(0.8);
    const at = (u: number) => walking(kind, REST[kind], u, 1, [0, 1], 0);
    for (let u = 0; u < 1; u += 0.05) {
      const low = Math.min(...at(u).feet.map((f, i) => f.at.y - REST[kind].feet[i].at.y));
      expect(low).toBeLessThan(0.01);
    }
    expect(at(1).feet[0].at.z).toBeCloseTo(at(0).feet[0].at.z);
    expect(at(0.8).feet[0].at.y).toBeGreaterThan(REST[kind].feet[0].at.y + 0.05);
  });
});
