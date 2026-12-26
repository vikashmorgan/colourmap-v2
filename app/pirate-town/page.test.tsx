import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/TownWalk', () => ({
  default: ({ side }: { side: string }) => <div data-testid="town">{side}</div>,
}));

import PirateTownPage, { metadata } from './page';

it('opens the Pirate town', () => {
  render(<PirateTownPage />);
  expect(screen.getByTestId('town').textContent).toBe('pirate');
  expect(metadata.title).toBe('Pirate Town');
});
