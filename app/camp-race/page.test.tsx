import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

vi.mock('@/components/rebel-race/CampRace', () => ({ default: () => <p>the race</p> }));

import CampRacePage, { metadata } from './page';

it('opens the race round the camp', () => {
  render(<CampRacePage />);
  expect(screen.getByText('the race')).toBeTruthy();
  expect(metadata.title).toBe('Round the Camp');
});
