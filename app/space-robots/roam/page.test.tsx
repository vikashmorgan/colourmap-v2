import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/SpaceRobots', () => ({ Roam: () => <div data-testid="roam" /> }));

import RoamPage from './page';

describe('Free roam page', () => {
  it('is the places to roam', () => {
    render(<RoamPage />);
    expect(screen.getByTestId('roam')).toBeDefined();
  });
});
