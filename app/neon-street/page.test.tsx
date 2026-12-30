import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('@/components/TownWalk', () => ({
  default: ({ side, outOf }: { side: string; outOf?: string }) => (
    <div data-testid="town">{`${side} ${outOf}`}</div>
  ),
}));

import NeonStreetPage, { metadata } from './page';

afterEach(cleanup);
const open = async (q: { from?: string }) =>
  render(await NeonStreetPage({ searchParams: Promise.resolve(q) }));

it('opens the neon street', async () => {
  await open({});
  expect(screen.getByTestId('town').textContent).toBe('neon undefined');
  expect(metadata.title).toBe('Neon Street');
});

it.each(['cellar', 'restaurant'])('knows when you come out of the %s', async (from) => {
  await open({ from });
  expect(screen.getByTestId('town').textContent).toBe(`neon ${from}`);
});

it('starts at the beginning for a door it does not know', async () => {
  await open({ from: 'toString' });
  expect(screen.getByTestId('town').textContent).toBe('neon undefined');
});
