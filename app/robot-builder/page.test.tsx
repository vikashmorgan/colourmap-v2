import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/RobotBuilder', () => ({ default: () => <div data-testid="builder" /> }));

import RobotBuilderPage, { metadata } from './page';

it('opens the robot builder', () => {
  render(<RobotBuilderPage />);
  expect(screen.getByTestId('builder')).toBeTruthy();
  expect(metadata.title).toBe('Robot Creator');
});
