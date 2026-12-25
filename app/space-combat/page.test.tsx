import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/SpaceFlight', () => ({
  default: ({ fights }: { fights?: boolean }) => (
    <div data-testid="game" data-fights={String(!!fights)} />
  ),
}));

import SpaceCombatPage, { metadata } from './page';

it('goes straight into the ship battle', () => {
  render(<SpaceCombatPage />);
  expect(screen.getByTestId('game').dataset.fights).toBe('true');
  expect(metadata.title).toBe('Space Combat');
});
