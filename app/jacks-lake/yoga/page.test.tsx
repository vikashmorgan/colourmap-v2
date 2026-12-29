import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/JackYoga', () => ({ default: () => <div data-testid="roof" /> }));

import JackYogaPage, { metadata } from './page';

it('opens the roof in the morning', () => {
  render(<JackYogaPage />);
  expect(screen.getByTestId('roof')).toBeTruthy();
  expect(metadata.title).toBe('Jack’s Morning Yoga');
});
