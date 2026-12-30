import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Cross, PunchButton, TURN, useAim } from './Aim';

afterEach(cleanup);

function Pads({
  turn,
  fire,
}: {
  turn: (y: number, p: number) => void;
  fire: (on: boolean) => void;
}) {
  const aim = useAim(turn, fire);
  return (
    <>
      <div data-testid="zone" {...aim(false)} />
      <button type="button" {...aim(true)}>
        Fire
      </button>
    </>
  );
}

describe('aiming on foot', () => {
  it('turns with the thumb, up and down too, and never fires by itself', () => {
    const [turn, fire] = [vi.fn(), vi.fn()];
    render(<Pads turn={turn} fire={fire} />);
    const zone = screen.getByTestId('zone');
    fireEvent.pointerMove(zone, { pointerId: 1, clientX: 50, clientY: 50 });
    expect(turn).not.toHaveBeenCalled();
    fireEvent.pointerDown(zone, { pointerId: 1, clientX: 50, clientY: 50 });
    fireEvent.pointerMove(zone, { pointerId: 1, clientX: 60, clientY: 40 });
    expect(turn.mock.calls[0][0]).toBeCloseTo(-10 * TURN.finger);
    expect(turn.mock.calls[0][1]).toBeGreaterThan(0);
    fireEvent.pointerUp(zone, { pointerId: 1 });
    fireEvent.pointerMove(zone, { pointerId: 1, clientX: 90, clientY: 40 });
    expect(turn).toHaveBeenCalledOnce();
    expect(fire).not.toHaveBeenCalled();
  });

  it('aims on the Fire button while it is held', () => {
    const [turn, fire] = [vi.fn(), vi.fn()];
    render(<Pads turn={turn} fire={fire} />);
    const b = screen.getByRole('button', { name: 'Fire' });
    fireEvent.pointerDown(b, { pointerId: 2, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(b, { pointerId: 2, clientX: 5, clientY: 0 });
    fireEvent.pointerUp(b, { pointerId: 2 });
    expect(fire.mock.calls).toEqual([[true], [false]]);
    expect(turn).toHaveBeenCalledOnce();
  });

  it('warms the cross on somebody, and punches with a tap', () => {
    const onPunch = vi.fn();
    const { container, rerender } = render(<Cross />);
    const ink = () => container.querySelector('circle')?.getAttribute('fill');
    const cool = ink();
    rerender(<Cross on />);
    expect(ink()).not.toBe(cool);
    render(<PunchButton onPunch={onPunch} look={{}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Punch' }));
    expect(onPunch).toHaveBeenCalled();
  });

  it('closes a circle round the cross when the big ray is ready', () => {
    const { rerender } = render(<Cross />);
    expect(screen.queryByTestId('full')).toBeNull();
    rerender(<Cross full />);
    expect(screen.getByTestId('full')).toBeTruthy();
  });
});
