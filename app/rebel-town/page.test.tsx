import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('@/components/TownWalk', () => ({
  default: ({ side, fromTrail }: { side: string; fromTrail?: boolean }) => (
    <div data-testid="town">{fromTrail ? `${side} out of the sand` : side}</div>
  ),
}));

import RebelTownPage, { metadata } from './page';

afterEach(cleanup);

it('opens the Rebel town', async () => {
  render(await RebelTownPage({ searchParams: Promise.resolve({}) }));
  expect(screen.getByTestId('town').textContent).toBe('rebel');
  expect(metadata.title).toBe('Rebel Town');
});

it('opens it out of the blown sand when you rode there', async () => {
  render(await RebelTownPage({ searchParams: Promise.resolve({ from: 'trail' }) }));
  expect(screen.getByTestId('town').textContent).toBe('rebel out of the sand');
});
