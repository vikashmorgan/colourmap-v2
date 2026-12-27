import { describe, expect, it } from 'vitest';
import { PONCHOS } from '@/components/mothership/rebel-poncho';
import { FOLK } from './folk';

describe('who lives in the Rebel town', () => {
  it('has no two alike', () => {
    const heads = FOLK.map(({ choice: { head } }) => `${head?.skull} ${head?.face} ${head?.ears}`);
    expect(new Set(heads).size).toBe(FOLK.length);
    expect(new Set(FOLK.map((f) => f.manner.late)).size).toBe(FOLK.length);
  });

  it('looks at you with glass eyes or one slot: no slanted ones', () => {
    for (const { choice, name } of FOLK) expect(choice.head?.face, name).not.toBe('slits');
  });

  it('wears mostly plain ponchos and painted chests', () => {
    const ponchos = FOLK.flatMap(({ choice: { poncho } }) => (poncho ? [PONCHOS[poncho]] : []));
    expect(ponchos.length).toBeGreaterThan(2);
    expect(ponchos.filter((p) => 'band' in p).length).toBe(1);
    expect(FOLK.filter((f) => f.choice.crate).length).toBeGreaterThan(2);
  });
});
