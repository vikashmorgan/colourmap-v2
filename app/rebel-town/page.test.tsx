import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('@/components/TownWalk', () => ({
  default: (p: { side: string; fromTrail?: boolean; fromBar?: boolean }) => (
    <div data-testid="town">
      {p.fromTrail ? `${p.side} out of the sand` : p.fromBar ? `${p.side} by the bar` : p.side}
    </div>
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

it('puts you down before the bikers’ bar when you come out of it', async () => {
  render(await RebelTownPage({ searchParams: Promise.resolve({ from: 'bar' }) }));
  expect(screen.getByTestId('town').textContent).toBe('rebel by the bar');
});
