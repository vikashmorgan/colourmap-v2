import { expect, it } from 'vitest';
import { standing, standStill } from '@/lib/art/stand-still';

it('stands still only while it is told to', () => {
  expect(standing()).toBe(false);
  standStill(true);
  expect(standing()).toBe(true);
  standStill(false);
  expect(standing()).toBe(false);
});
