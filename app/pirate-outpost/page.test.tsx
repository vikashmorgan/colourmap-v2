import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/TownWalk', () => ({
  default: ({ side }: { side: string }) => <div data-testid="town">{side}</div>,
}));

import PirateOutpostPage, { metadata } from './page';

it('opens the hidden outpost', () => {
  render(<PirateOutpostPage />);
  expect(screen.getByTestId('town').textContent).toBe('outpost');
  expect(metadata.title).toBe('The Hidden Outpost');
});
