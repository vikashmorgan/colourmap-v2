import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/BladeDuel', () => ({
  default: ({ hunt }: { hunt?: boolean }) => <div data-testid="game" data-hunt={String(!!hunt)} />,
}));

import MoundHuntPage, { metadata } from './page';

it('opens the hunt in the mounds', () => {
  render(<MoundHuntPage />);
  expect(screen.getByTestId('game').dataset.hunt).toBe('true');
  expect(metadata.title).toBe('Mound Hunt');
});
