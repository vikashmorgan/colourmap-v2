import { describe, expect, it } from 'vitest';
import { along, between, hipsOver, pose, STANDS } from './body-pose';

const BODY = { joint: 0.1, sole: 0.08, knee: 0.07 };

describe('a body told as angles', () => {
  it('goes from one pose to the next at their moments, and stays in the last', () => {
    const [a, b] = [pose({ up: 0 }), pose({ up: 1, head: [0.4, 0, 0] })];
    const line = [[1, a] as const, [2, b] as const, [4, a] as const];
    expect(along(line, 0)).toBe(a);
    expect(along(line, 1.5).up).toBeCloseTo(0.5);
    expect(along(line, 1.5).head[0]).toBeCloseTo(0.2);
    expect(along(line, 3).up).toBeCloseTo(0.5);
    expect(along(line, 9)).toBe(a);
    expect(between(a, b, 1)).toEqual(b);
  });

  it('puts his feet on the ground, or his knees when he is down on them', () => {
    const straight: [number, number, number] = [0, 0, 0];
    const up = hipsOver(pose({ legs: [straight, straight] }), [0.5, 0.5], BODY);
    expect(up).toBeCloseTo(0.5 + 0.5 + 0.08 + 0.1);
    const knees: [number, number, number] = [0, 0, Math.PI / 2];
    const down = hipsOver(pose({ legs: [knees, knees] }), [0.5, 0.5], BODY);
    expect(down).toBeCloseTo(0.5 + 0.07 + 0.1);
    // In the air he is as much higher as the pose says.
    expect(hipsOver({ ...STANDS, up: 0.6 }, [0.5, 0.5], BODY)).toBeCloseTo(
      hipsOver(STANDS, [0.5, 0.5], BODY) + 0.6,
    );
  });
});
