import { describe, expect, it } from 'vitest';
import { BALLROOM, ELBOW_ROOM } from './mothership';
import { PIRATES } from './pirates';

describe('the pirates', () => {
  it('are six, each with a name, a place and one short line', () => {
    expect(PIRATES.map((p) => p.id)).toEqual(['hask', 'dray', 'tamber', 'skarn', 'vesk', 'grit']);
    expect(new Set(PIRATES.map((p) => p.name)).size).toBe(6);
    for (const p of PIRATES) expect(p.says.length).toBeLessThan(80);
  });

  it('stand inside the ball room, in front of the ring, with room to walk between them', () => {
    for (const p of PIRATES) {
      const far = Math.hypot(...p.at);
      expect(far).toBeGreaterThan(17.6 + 0.8);
      expect(far).toBeLessThan(BALLROOM.r - 4);
      for (const q of PIRATES)
        if (q !== p)
          expect(Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1])).toBeGreaterThan(ELBOW_ROOM * 2);
    }
  });

  it('face the way you come in', () => {
    for (const p of PIRATES) expect(Math.cos(p.yaw)).toBeLessThan(0);
  });
});
