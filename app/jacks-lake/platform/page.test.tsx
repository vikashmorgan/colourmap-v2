import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/JackFloat', () => ({ default: () => <div data-testid="float" /> }));

import JackFloatPage, { metadata } from './page';

it('opens the platform on the lake', () => {
  render(<JackFloatPage />);
  expect(screen.getByTestId('float')).toBeTruthy();
  expect(metadata.title).toBe('Jack’s Yoga on the Water');
});
