import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/JackLake', () => ({ default: () => <div data-testid="game" /> }));

import JacksLakePage, { metadata } from './page';

it('opens the house on the lake', () => {
  render(<JacksLakePage />);
  expect(screen.getByTestId('game')).toBeTruthy();
  expect(metadata.title).toBe('Jack’s Lake');
});
