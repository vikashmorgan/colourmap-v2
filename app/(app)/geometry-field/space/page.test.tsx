import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// Space needs WebGL; the page only has to hand it over.
vi.mock('@/components/SpaceFlight', () => ({ default: () => <div data-testid="space" /> }));

import SpacePage, { metadata } from './page';

describe('Space page', () => {
  it('shows the fleet battle under its own title', async () => {
    render(<SpacePage />);
    expect(await screen.findByTestId('space')).toBeDefined();
    expect(metadata.title).toBe('Space');
    expect(String(metadata.description)).toMatch(/Sputnik/);
  });
});
