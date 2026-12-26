import { describe, expect, it } from 'vitest';
import { Flow, turned, turnFrom } from './blade-flow';
import { movePose, type Pose, READY, type V3 } from './blade-moves';

const DT = 1 / 120;
const apart = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const swinging =
  (rate: number) =>
  (t: number) =>
  (ahead: number): Pose => ({
    ...READY,
    blade: [Math.sin((t + ahead) * rate), 0, Math.cos((t + ahead) * rate)],
  });

describe('getting from one movement into the next', () => {
  it('turns one direction into another and back', () => {
    const [a, b]: V3[] = [
      [0, 0, 1],
      [0, 1, 0],
    ];
    expect(apart(turned(a, turnFrom(a, b)), b)).toBeLessThan(1e-9);
    expect(turnFrom(a, a)).toEqual([0, 0, 0]);
    const over = turned(a, turnFrom(a, [0, 0, -1]));
    expect(apart(over, [0, 0, -1])).toBeLessThan(1e-9);
  });

  it('starts from where the body was, and arrives', () => {
    const f = new Flow(READY);
    const to = movePose('cut1', 0.1);
    f.step(() => READY, 'ready', DT, 20);
    f.step(() => to, 'low', DT, 20);
    expect(apart(f.pose.hilt, READY.hilt)).toBeLessThan(0.05);
    for (let i = 0; i < 90; i++) f.step(() => to, 'low', DT, 20);
    expect(apart(f.pose.hilt, to.hilt)).toBeLessThan(0.001);
    expect(apart(f.pose.blade, to.blade)).toBeLessThan(0.001);
  });

  /** A blade turning to the right, handed a new place to be; how it moves just after. */
  function handOver(blade: V3, dead = false) {
    const f = new Flow(READY);
    const at = swinging(9);
    for (let i = 0; i < 60; i++) f.step(at(i * DT), 'swing', DT, 20);
    const was = f.pose.blade;
    const to: Pose = { ...READY, blade };
    f.step(() => to, 'next', DT, 12, dead);
    // Up is +y: positive turns it on the way it was going.
    const on = turnFrom(was, f.pose.blade)[1] / DT;
    for (let i = 0; i < 120; i++) f.step(() => to, 'next', DT, 12);
    expect(apart(f.pose.blade, blade)).toBeLessThan(0.02);
    return on;
  }

  it('keeps the speed the blade had, and goes on round rather than back', () => {
    // After 60 steps it points about 4.4 radians round: this is behind it, the short way is back.
    const behind: V3 = [Math.sin(2.2), 0, Math.cos(2.2)];
    expect(handOver(behind)).toBeGreaterThan(5);
  });

  it('carries nothing on when it was stopped dead', () => {
    const behind: V3 = [Math.sin(2.2), 0, Math.cos(2.2)];
    expect(handOver(behind, true)).toBeLessThan(1);
  });

  it('gives when it is knocked, and comes back', () => {
    const f = new Flow(READY);
    for (let i = 0; i < 3; i++) f.step(() => READY, 'ready', DT, 20);
    f.jolt([1, 0, -0.4], 1);
    let most = 0;
    let chest = 0;
    for (let i = 0; i < 120; i++) {
      const p = f.step(() => READY, 'ready', DT, 20);
      most = Math.max(most, apart(p.blade, READY.blade));
      chest = Math.max(chest, READY.lean - p.lean);
    }
    const gave = most;
    // The chest goes after it.
    expect(chest).toBeGreaterThan(0.02);
    expect(gave).toBeGreaterThan(0.1);
    expect(apart(f.pose.hilt, READY.hilt)).toBeLessThan(0.01);
  });
});
