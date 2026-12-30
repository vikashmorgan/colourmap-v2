import { describe, expect, it } from 'vitest';
import { newFists, PUNCHES, stepFists, throwPunch } from './combat';
import { fistsBody, punchBody } from './punch-pose';

describe('your punches as a body', () => {
  it('stretches the arm that strikes, and draws it back before', () => {
    // An elbow near 0 is a straight arm.
    const elbow = (id: 'jab' | 'cross', arm: 0 | 1, out: number) => punchBody(id, out).arms[arm][2];
    expect(elbow('jab', 0, 1)).toBeGreaterThan(-0.2);
    expect(elbow('cross', 1, 1)).toBeGreaterThan(-0.2);
    expect(elbow('jab', 0, 0)).toBeLessThan(-1.5);
    expect(punchBody('hook', -0.35).chest).not.toEqual(punchBody('hook', 0).chest);
  });

  it('stands on guard between two of a row, and is itself again after it', () => {
    const f = newFists();
    expect(fistsBody(f)).toBeNull();
    throwPunch(f, null);
    expect(fistsBody(f)).not.toBeNull();
    for (let t = 0; t < PUNCHES[0].lasts + 0.05; t += 0.02) stepFists(f, 0.02);
    expect(fistsBody(f)).toEqual(punchBody('jab', 0));
    for (let t = 0; t < 1; t += 0.02) stepFists(f, 0.02);
    expect(fistsBody(f)).toBeNull();
  });
});
