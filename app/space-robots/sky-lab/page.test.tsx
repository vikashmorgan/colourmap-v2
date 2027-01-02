import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/SkyLab', () => ({ default: () => <div data-testid="lab" /> }));

import SkyLabPage, { metadata } from './page';

describe('the page of the Sky Maps lab', () => {
  it('opens the lab', () => {
    render(<SkyLabPage />);
    expect(screen.getByTestId('lab')).toBeDefined();
    expect(metadata.title).toContain('Sky Maps lab');
  });
});
