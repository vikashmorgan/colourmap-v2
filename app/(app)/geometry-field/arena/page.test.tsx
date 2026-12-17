import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// The Arena needs WebGL; the page only has to hand it over.
vi.mock('@/components/Arena', () => ({ default: () => <div data-testid="arena" /> }));

import ArenaPage, { metadata } from './page';

describe('Arena page', () => {
  it('shows the Arena under its own title', () => {
    render(<ArenaPage />);
    expect(screen.getByTestId('arena')).toBeDefined();
    expect(metadata.title).toBe('Arena');
    expect(String(metadata.description)).toMatch(/goblins and lizardmen/);
  });
});
