import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/TownWalk', () => ({
  default: ({ side }: { side: string }) => <div data-testid="town">{side}</div>,
}));

import RebelTownPage, { metadata } from './page';

it('opens the Rebel town', () => {
  render(<RebelTownPage />);
  expect(screen.getByTestId('town').textContent).toBe('rebel');
  expect(metadata.title).toBe('Rebel Town');
});
