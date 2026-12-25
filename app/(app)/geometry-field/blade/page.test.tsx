import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// The fight needs WebGL; the page only has to hand it over.
vi.mock('@/components/BladeDuel', () => ({ default: () => <div data-testid="blade" /> }));

import BladePage, { metadata } from './page';

describe('Light blade page', () => {
  it('shows the fight under its own title', () => {
    render(<BladePage />);
    expect(screen.getByTestId('blade')).toBeDefined();
    expect(metadata.title).toBe('Light blade');
  });
});
