import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/Arena', () => ({
  default: ({ site }: { site?: boolean }) => <div data-testid="arena" data-site={String(site)} />,
}));

import DeltaClashPage, { metadata } from './page';

describe('Delta Clash page', () => {
  it('is the arena on its own, as its own site', () => {
    render(<DeltaClashPage />);
    expect(screen.getByTestId('arena').dataset.site).toBe('true');
    expect(String(metadata.title)).toBe('Delta Clash');
  });
});
