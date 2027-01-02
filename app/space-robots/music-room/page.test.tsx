import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/MusicRoom', () => ({ default: () => <div data-testid="room" /> }));

import MusicRoomPage, { metadata } from './page';

describe('the page of the music room', () => {
  it('opens the room', () => {
    render(<MusicRoomPage />);
    expect(screen.getByTestId('room')).toBeDefined();
    expect(metadata.title).toContain('Music room');
  });
});
