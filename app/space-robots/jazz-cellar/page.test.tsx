import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/JazzCellar', () => ({ default: () => <div data-testid="cellar" /> }));

import JazzCellarPage, { metadata } from './page';

describe('the page of the jazz cellar', () => {
  it('opens the cellar', () => {
    render(<JazzCellarPage />);
    expect(screen.getByTestId('cellar')).toBeDefined();
    expect(metadata.title).toContain('Jazz cellar');
  });
});
