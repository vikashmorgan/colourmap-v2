import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/VeloRide', () => ({ default: () => <div data-testid="ride" /> }));

import PetitVeloPage, { metadata } from './page';

it('opens the bicycle ride', () => {
  render(<PetitVeloPage />);
  expect(screen.getByTestId('ride')).toBeTruthy();
  expect(metadata.title).toBe('Petit Vélo');
});
