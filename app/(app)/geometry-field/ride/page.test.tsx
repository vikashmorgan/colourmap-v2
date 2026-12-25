import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// The ride needs WebGL; the page only has to hand it over.
vi.mock('@/components/LizardRide', () => ({ default: () => <div data-testid="ride" /> }));

import RidePage, { metadata } from './page';

describe('Lizard Ride page', () => {
  it('shows the ride under its own title', () => {
    render(<RidePage />);
    expect(screen.getByTestId('ride')).toBeDefined();
    expect(metadata.title).toBe('Lizard Ride');
    expect(String(metadata.description)).toMatch(/lizard/);
  });
});
