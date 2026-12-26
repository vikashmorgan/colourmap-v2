import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/BladeDuel', () => ({
  default: ({ tower }: { tower?: boolean }) => (
    <div data-testid="game" data-tower={String(!!tower)} />
  ),
}));

import RadioTowerPage, { metadata } from './page';

it('opens the mission on the radio mountain', () => {
  render(<RadioTowerPage />);
  expect(screen.getByTestId('game').dataset.tower).toBe('true');
  expect(metadata.title).toBe('The Radio Tower');
});
