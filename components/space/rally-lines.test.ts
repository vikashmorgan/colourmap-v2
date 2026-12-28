import { expect, it } from 'vitest';
import { RALLY_DECKS } from '@/lib/art/race-decks';
import { MARS_GROUND } from '@/lib/art/space';
import { rallyLines } from './rally-lines';

it('draws every pipe and high road of the rally, and their lamps', () => {
  const v = rallyLines({ value: 0 });
  expect(v.position.y).toBe(MARS_GROUND);
  expect(v.children).toHaveLength(RALLY_DECKS.length + 1);
});
