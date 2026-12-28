import { expect, it } from 'vitest';
import { CANYON_DECKS } from '@/lib/art/race-decks';
import { MARS_GROUND } from '@/lib/art/space';
import { linesView } from './canyon-lines';

it('draws every pipe and high road of the canyon', () => {
  const v = linesView();
  expect(v.position.y).toBe(MARS_GROUND);
  const names = v.children.map((o) => o.userData.canyon).filter(Boolean);
  expect(names).toEqual(CANYON_DECKS.map((d) => d.id));
});
