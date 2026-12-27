import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/SpaceRobots', () => ({ default: () => <div data-testid="menu" /> }));

import SpaceRobotsPage, { metadata } from './page';

describe('Space Robots page', () => {
  it('is the main menu', () => {
    render(<SpaceRobotsPage />);
    expect(screen.getByTestId('menu')).toBeDefined();
    expect(metadata.title).toBe('Space Robots');
  });
});
