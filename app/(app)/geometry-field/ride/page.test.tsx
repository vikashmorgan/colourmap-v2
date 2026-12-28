import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The ride needs WebGL; the page only has to hand it over.
vi.mock('@/components/LizardRide', () => ({
  default: ({ trail }: { trail?: boolean }) => (
    <div data-testid="ride">{trail ? 'trail' : 'dunes'}</div>
  ),
}));

import RidePage, { metadata } from './page';

afterEach(cleanup);

describe('Lizard Ride page', () => {
  it('starts on the road to the Rebel town when asked to', async () => {
    render(await RidePage({ searchParams: Promise.resolve({ trail: '1' }) }));
    expect(screen.getByTestId('ride').textContent).toBe('trail');
  });

  it('shows the ride under its own title', async () => {
    render(await RidePage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByTestId('ride').textContent).toBe('dunes');
    expect(metadata.title).toBe('Lizard Ride');
    expect(String(metadata.description)).toMatch(/lizard/);
  });
});
