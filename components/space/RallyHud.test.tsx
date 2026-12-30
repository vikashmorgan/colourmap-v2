import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { asItCame } from '@/lib/art/bike-tune';
import type { Says } from '@/lib/art/space-race-opening';
import type { RallyStatus } from '@/lib/art/space-rally';
import { FlameTank, placeName, RallyBar, RallyCard, RallyFilm } from './RallyHud';

const race = (over: Partial<RallyStatus> = {}): RallyStatus => ({
  name: 'Mars Rally',
  phase: 'race',
  pit: false,
  tune: asItCame(),
  place: 2,
  of: 4,
  lap: 1,
  laps: 2,
  time: 83.4,
  tank: 0.5,
  flow: 0,
  speed: 418,
  order: ['Needle', 'You', 'Rust', 'The Ox'],
  ...over,
});

afterEach(cleanup);

describe('the race screen', () => {
  it('counts your flow over the flame, and says nothing of it when there is none', () => {
    const { rerender } = render(<FlameTank tank={0.4} flow={3} />);
    expect(screen.getByTestId('rally-flow').textContent).toBe('Flow 3');
    rerender(<FlameTank tank={0.4} />);
    expect(screen.queryByTestId('rally-flow')).toBeNull();
  });

  it('names places', () => {
    expect([1, 2, 3, 4, 11, 21].map(placeName)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '21st',
    ]);
  });

  it('shows place, lap, clock and speed', () => {
    render(<RallyBar race={race()} />);
    expect(screen.getByTestId('rally-place').textContent).toContain('2nd of 4');
    expect(screen.getByTestId('rally-lap').textContent).toContain('Lap 1 of 2');
    expect(screen.getByTestId('rally-clock').textContent).toContain('1:23.4');
    expect(screen.getByTestId('rally-speed').textContent).toContain('418 km/h');
  });

  it('shows the flame left, never past its ends', () => {
    const { rerender } = render(<FlameTank tank={0.5} />);
    expect(screen.getByLabelText('Flame').getAttribute('value')).toBe('50');
    rerender(<FlameTank tank={1.4} />);
    expect(screen.getByTestId('rally-tank').style.width).toBe('100%');
  });

  it('ends with your place, the order, and two ways on', () => {
    const again = vi.fn();
    const leave = vi.fn();
    const { rerender } = render(<RallyCard race={race()} onAgain={again} onLeave={leave} />);
    expect(screen.getByRole('heading').textContent).toContain('You came 2nd');
    expect(screen.getAllByRole('listitem').map((l) => l.textContent)).toEqual([
      '1 Needle',
      '2 You',
      '3 Rust',
      '4 The Ox',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Race again' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fly on' }));
    expect(again).toHaveBeenCalledOnce();
    expect(leave).toHaveBeenCalledOnce();
    rerender(<RallyCard race={race({ place: 1 })} onAgain={again} onLeave={leave} />);
    expect(screen.getByRole('heading').textContent).toContain('You won the Mars Rally');
  });

  it('names the race and then its riders over the drone, and a tap goes on to the count', () => {
    const skip = vi.fn();
    const film = (says: Says | null, touch = true) => (
      <RallyFilm race={race({ phase: 'grid' })} says={says} touch={touch} onSkip={skip} />
    );
    const { rerender } = render(film('race'));
    expect(screen.getByTestId('rally-title').textContent).toBe('Mars Rally');
    expect(screen.getByText('Tap to start')).toBeTruthy();
    rerender(film('riders', false));
    expect(screen.queryByTestId('rally-title')).toBeNull();
    expect(screen.getByTestId('rally-riders').textContent).toBe(
      'Needle  ·  Rust  ·  The Ox  ·  You',
    );
    expect(screen.getByText('Enter to start')).toBeTruthy();
    rerender(film('mafia'));
    expect(screen.queryByTestId('rally-riders')).toBeNull();
    expect(screen.getByTestId('rally-team').textContent).toBe('The Robot Mafia');
    fireEvent.click(screen.getByRole('button', { name: 'Skip to the start' }));
    expect(skip).toHaveBeenCalledOnce();
  });
});
