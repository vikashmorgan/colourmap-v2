import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// The mothership needs WebGL; the page only has to hand it over.
vi.mock('@/components/Mothership', () => ({ default: () => <div data-testid="mothership" /> }));

import MothershipPage, { metadata } from './page';

describe('Mothership page', () => {
  it('shows the walk inside the mothership under its own title', () => {
    render(<MothershipPage />);
    expect(screen.getByTestId('mothership')).toBeDefined();
    expect(metadata.title).toBe('Mothership');
    expect(String(metadata.description)).toMatch(/temple/);
  });
});
