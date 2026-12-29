import { describe, expect, it } from 'vitest';
import { GUARDS, OFFICERS, SALUTE, SOLDIERS, WORKERS } from './crew';

describe('the people of the communist halls', () => {
  it('salutes with the right hand up at the brow and the left one down', () => {
    const [left, right] = SALUTE.hands ?? [];
    expect(right?.[1]).toBeGreaterThan(1.6);
    expect(right?.[0]).toBeLessThan(0);
    expect(left?.[1]).toBeLessThan(1);
  });

  it('dresses soldiers, guards and officers in the army clothes', () => {
    for (const c of [...SOLDIERS, ...GUARDS, ...OFFICERS]) expect(c.army).toBeTruthy();
    expect(WORKERS.length).toBeGreaterThan(5);
  });
});
