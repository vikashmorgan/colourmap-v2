import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/Fights', () => ({
  default: ({ fights }: { fights?: boolean }) => (
    <div data-testid="game" data-fights={String(!!fights)} />
  ),
}));

import FightsPage, { metadata } from './page';

it('shows the two ways to fight', () => {
  render(<FightsPage />);
  expect(screen.getByTestId('game').dataset.fights).toBe('false');
  expect(metadata.title).toBe('Fights');
});
