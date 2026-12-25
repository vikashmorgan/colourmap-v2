import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/BladeDuel', () => ({
  default: ({ fights }: { fights?: boolean }) => (
    <div data-testid="game" data-fights={String(!!fights)} />
  ),
}));

import SwordFightsPage, { metadata } from './page';

it('opens the light blade fights', () => {
  render(<SwordFightsPage />);
  expect(screen.getByTestId('game').dataset.fights).toBe('true');
  expect(metadata.title).toBe('Arena Sword Fights');
});
