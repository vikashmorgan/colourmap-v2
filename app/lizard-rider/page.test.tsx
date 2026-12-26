import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/LizardRide', () => ({
  default: ({ game, boss }: { game?: boolean; boss?: boolean }) => (
    <div data-testid="ride" data-game={String(!!game)} data-boss={String(!!boss)} />
  ),
}));

import LizardRiderPage, { metadata } from './page';

it.each([
  [{}, 'false'],
  [{ boss: '1' }, 'true'],
])('opens the ride as a game, at the hunt when asked: %o', async (query, boss) => {
  render(await LizardRiderPage({ searchParams: Promise.resolve(query) }));
  const ride = screen.getAllByTestId('ride').at(-1);
  expect(ride?.dataset).toMatchObject({ game: 'true', boss });
  expect(metadata.title).toBe('Lizard Rider');
});
