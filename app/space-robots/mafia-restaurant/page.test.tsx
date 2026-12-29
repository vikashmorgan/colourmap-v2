import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/MafiaRestaurant', () => ({ default: () => <div data-testid="room" /> }));

import MafiaRestaurantPage, { metadata } from './page';

describe('the page of the mafia restaurant', () => {
  it('opens the restaurant', () => {
    render(<MafiaRestaurantPage />);
    expect(screen.getByTestId('room')).toBeDefined();
    expect(metadata.title).toContain('Mafia restaurant');
  });
});
