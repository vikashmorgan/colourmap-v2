import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/SkyCompound', () => ({ default: () => <div data-testid="compound" /> }));

import SkyCompoundPage, { metadata } from './page';

describe('the page of the Sky Maps compound', () => {
  it('opens the compound', () => {
    render(<SkyCompoundPage />);
    expect(screen.getByTestId('compound')).toBeDefined();
    expect(metadata.title).toContain('Sky Maps compound');
  });
});
