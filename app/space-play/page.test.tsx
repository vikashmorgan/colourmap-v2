import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/SpaceFlight', () => ({
  default: () => <div data-testid="space-flight" />,
}));
vi.mock('@/components/space/SpaceOffline', () => ({
  SpaceOffline: () => <div data-testid="space-offline" />,
}));

import SpacePlayPage, { metadata } from './page';

describe('Space play page', () => {
  it('is the space game on its own, kept for offline play', async () => {
    render(<SpacePlayPage />);
    expect(await screen.findByTestId('space-flight')).toBeDefined();
    expect(screen.getByTestId('space-offline')).toBeDefined();
  });

  it('has its own home-screen manifest, not the Brain app one', () => {
    expect(metadata.manifest).toBe('/space.webmanifest');
  });
});
