import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// The ride needs WebGL; the page only has to hand it over.
vi.mock('@/components/MegalodonRide', () => ({ default: () => <div data-testid="ride" /> }));

import MegalodonPage, { metadata } from './page';

describe('Megalodon Ride page', () => {
  it('shows the ride under its own title', () => {
    render(<MegalodonPage />);
    expect(screen.getByTestId('ride')).toBeDefined();
    expect(metadata.title).toBe('Megalodon Ride');
    expect(String(metadata.description)).toMatch(/megalodon/);
  });
});
