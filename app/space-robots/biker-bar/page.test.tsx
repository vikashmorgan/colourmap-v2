import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/BikerBar', () => ({ default: () => <div data-testid="bar" /> }));

import BikerBarPage, { metadata } from './page';

describe('the page of the bikers’ bar', () => {
  it('opens the bar', () => {
    render(<BikerBarPage />);
    expect(screen.getByTestId('bar')).toBeDefined();
    expect(metadata.title).toContain('Bikers’ bar');
  });
});
