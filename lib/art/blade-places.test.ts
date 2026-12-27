import { describe, expect, it } from 'vitest';
import { PLACES, placeOf } from './blade-places';

describe('where you can fight', () => {
  it('offers the ball room and the arenas, each with what its Force does', () => {
    expect(PLACES.map((p) => p.id)).toEqual([
      'ball',
      'temple',
      'mesa',
      'dome',
      'mine',
      'ring',
      'throne',
      'halo',
      'fire',
    ]);
    for (const p of PLACES) expect(p.power).toMatch(/^[A-Z].+: .+/);
  });

  it('reads a place from the address, and asks when there is none', () => {
    expect(placeOf('dome')).toBe('dome');
    expect(placeOf('moon')).toBeNull();
    expect(placeOf(null)).toBeNull();
  });
});
