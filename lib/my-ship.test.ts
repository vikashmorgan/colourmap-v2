import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_SPACE_DESIGN, SPACE_DESIGN_KEY } from '@/lib/art/space-design';
import { loadShipParts, loadSpaceDesign, saveSpaceDesign } from './my-ship';

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

it('keeps the ship as you painted it', () => {
  expect(loadSpaceDesign()).toEqual(DEFAULT_SPACE_DESIGN);
  const mine = { ...DEFAULT_SPACE_DESIGN, ship: 'talon', colour: 'rust' } as const;
  expect(saveSpaceDesign(mine)).toBe(true);
  expect(loadSpaceDesign()).toEqual(mine);
});

it('is the first ship when nothing sensible is kept, and says when nothing can be', () => {
  localStorage.setItem(SPACE_DESIGN_KEY, '{broken');
  expect(loadSpaceDesign()).toEqual(DEFAULT_SPACE_DESIGN);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('full');
  });
  expect(saveSpaceDesign(DEFAULT_SPACE_DESIGN)).toBe(false);
});

it('has the parts of the Garage ship', () => {
  expect(loadShipParts()).toHaveProperty('frame');
});
