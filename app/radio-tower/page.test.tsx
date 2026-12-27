import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/CoverFight', () => ({ default: () => <div data-testid="game" /> }));

import RadioTowerPage, { metadata } from './page';

it('opens the mission on the radio mountain', () => {
  render(<RadioTowerPage />);
  expect(screen.getByTestId('game')).toBeTruthy();
  expect(metadata.title).toBe('The Radio Tower');
});
