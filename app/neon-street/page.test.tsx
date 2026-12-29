import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('@/components/TownWalk', () => ({
  default: ({ side, fromCellar }: { side: string; fromCellar: boolean }) => (
    <div data-testid="town">{`${side} ${fromCellar}`}</div>
  ),
}));

import NeonStreetPage, { metadata } from './page';

afterEach(cleanup);
const open = async (q: { from?: string }) =>
  render(await NeonStreetPage({ searchParams: Promise.resolve(q) }));

it('opens the neon street', async () => {
  await open({});
  expect(screen.getByTestId('town').textContent).toBe('neon false');
  expect(metadata.title).toBe('Neon Street');
});

it('knows when you come up from the cellar', async () => {
  await open({ from: 'cellar' });
  expect(screen.getByTestId('town').textContent).toBe('neon true');
});
