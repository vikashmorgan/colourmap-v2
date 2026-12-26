import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/OldMine', () => ({ default: () => <div data-testid="old-mine" /> }));

import OldMinePage, { metadata } from './page';

it('opens the old mine by its own address', () => {
  render(<OldMinePage />);
  expect(screen.getByTestId('old-mine')).toBeTruthy();
  expect(metadata.title).toBe('The Old Mine');
});
