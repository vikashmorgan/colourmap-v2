import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/LizardRide', () => ({
  default: ({ game }: { game?: boolean }) => <div data-testid="ride" data-game={String(!!game)} />,
}));

import LizardRiderPage, { metadata } from './page';

it('opens the ride as a game', () => {
  render(<LizardRiderPage />);
  expect(screen.getByTestId('ride').dataset.game).toBe('true');
  expect(metadata.title).toBe('Lizard Rider');
});
