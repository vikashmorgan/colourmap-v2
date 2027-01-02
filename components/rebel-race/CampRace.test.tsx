import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
const race: { onEnd?: (place: number) => void; race?: () => Promise<unknown> } = {};
vi.mock('@/components/story/StoryRace', () => ({
  default: (p: typeof race & { line: string; onLeave: () => void }) => {
    Object.assign(race, p);
    return (
      <button type="button" onClick={p.onLeave}>
        {p.line}
      </button>
    );
  },
}));
vi.mock('./race-scene', () => ({
  CampRaceScene: class {
    world: unknown;
    constructor(_: unknown, o: { world: unknown }) {
      this.world = o.world;
    }
  },
}));

import CampRace from './CampRace';

afterEach(cleanup);

it('opens its own race, and leaves to the main menu', async () => {
  render(<CampRace />);
  const make = (await race.race?.()) as (c: unknown, w: unknown) => { world: unknown };
  expect(make(null, 'mars').world).toBe('mars');
  fireEvent.click(screen.getByText('Round the camp, over the green river'));
  expect(push).toHaveBeenCalledWith('/space-robots');
});

it('says what place you made, and lets you race again', () => {
  render(<CampRace />);
  act(() => race.onEnd?.(1));
  expect(screen.getByText('First home')).toBeTruthy();
  fireEvent.click(screen.getByText('Race again'));
  act(() => race.onEnd?.(3));
  expect(screen.getByText('3rd home')).toBeTruthy();
});
