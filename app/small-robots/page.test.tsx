import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/SmallRobots', () => ({ default: () => <div data-testid="bench" /> }));

import SmallRobotsPage, { metadata } from './page';

it('opens the bench of the small robots', () => {
  render(<SmallRobotsPage />);
  expect(screen.getByTestId('bench')).toBeTruthy();
  expect(metadata.title).toBe('Small Robots');
});
