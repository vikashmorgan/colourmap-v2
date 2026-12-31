import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_SHIP_LOOK,
  SHIP_COLOURS,
  SHIP_ENGINES,
  type ShipLook,
} from '@/lib/art/space-paint';
import { ShipPaint } from './ShipPaint';

const { ballSheet } = vi.hoisted(() => ({ ballSheet: vi.fn((w: string) => `sheet-${w}`) }));
vi.mock('./metal-balls', () => ({ ballSheet, SHEET: { cols: 5, rows: 4 } }));

afterEach(cleanup);
beforeEach(() => {
  ballSheet.mockReset().mockImplementation((w: string) => `sheet-${w}`);
});

const RUST: ShipLook = { ...DEFAULT_SHIP_LOOK, colour: 'rust', wear: 'worn' };
const show = (look: ShipLook = RUST) => {
  const onChange = vi.fn();
  const onPart = vi.fn();
  render(<ShipPaint look={look} onChange={onChange} onPart={onPart} />);
  return { onChange, onPart };
};
const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const open = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));
const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed');

describe('your ship’s look', () => {
  it('shows every metal as a ball by name, the chosen one and its finish pressed', () => {
    show();
    for (const c of SHIP_COLOURS) expect(pressed(c.name)).toBe(String(c.id === 'rust'));
    expect(screen.getByTestId('paint-name').textContent).toBe('Rust');
    expect(pressed('Worn')).toBe('true');
    expect(pressed('Clean')).toBe('false');
    expect(pressed('Damaged')).toBe('false');
  });

  it('dresses the balls in the chosen finish, plain colours where there is no 3D', async () => {
    show();
    const ball = () => screen.getByRole('button', { name: 'Gold' }).firstElementChild;
    expect((ball() as HTMLElement).style.backgroundImage).not.toContain('sheet');
    await vi.waitFor(() =>
      expect((ball() as HTMLElement).style.backgroundImage).toContain('sheet-worn'),
    );
    cleanup();
    ballSheet.mockImplementation(() => {
      throw new Error('no WebGL');
    });
    show();
    await waitFor(() => expect(ballSheet).toHaveBeenCalledTimes(2));
    expect((ball() as HTMLElement).style.backgroundImage).not.toContain('sheet');
    expect(pressed('Rust')).toBe('true');
  });

  it('draws no balls for a menu that is gone again at once', async () => {
    vi.useFakeTimers();
    show();
    cleanup();
    await vi.advanceTimersByTimeAsync(5000);
    expect(ballSheet).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('chooses the ball that a swipe leaves in the middle, once the row lies still', () => {
    vi.useFakeTimers();
    const { onChange } = show();
    const row = screen.getByRole('group', { name: 'Ship metal' });
    for (const x of [500, 300, 165]) {
      row.scrollLeft = x;
      fireEvent.scroll(row);
    }
    expect(onChange).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith({ ...RUST, colour: SHIP_COLOURS[2].id });
    vi.useRealTimers();
  });

  it('changes the metal and the finish each on its own', () => {
    const { onChange } = show();
    tap('Sage');
    expect(onChange).toHaveBeenLastCalledWith({ ...RUST, colour: 'sage' });
    tap('Damaged');
    expect(onChange).toHaveBeenLastCalledWith({ ...RUST, wear: 'damaged' });
  });

  it('offers every reactor, and says when they are being chosen', () => {
    const { onChange, onPart } = show();
    open('Reactors');
    expect(onPart).toHaveBeenLastCalledWith('reactors');
    expect(screen.queryByRole('button', { name: 'Sage' })).toBeNull();
    for (const e of SHIP_ENGINES) {
      tap(e.name);
      expect(onChange).toHaveBeenLastCalledWith({ ...RUST, engine: e.id });
    }
  });

  it('changes the neon’s colour and lines, and a colour lights it again', () => {
    const { onChange } = show();
    open('Neon');
    expect(pressed('Fire neon')).toBe('true');
    tap('Rose neon');
    expect(onChange).toHaveBeenLastCalledWith({ ...RUST, neon: 'rose' });
    tap('Chevrons');
    expect(onChange).toHaveBeenLastCalledWith({ ...RUST, lines: 'chevrons' });
    cleanup();
    const dark = show({ ...RUST, lines: 'none' });
    open('Neon');
    expect(pressed('Fire neon')).toBe('false');
    tap('Gold neon');
    expect(dark.onChange).toHaveBeenLastCalledWith({ ...RUST, neon: 'gold', lines: 'edges' });
  });

  it('changes the windows or takes the hull off', () => {
    const { onChange } = show();
    open('Hull');
    tap('Same metal');
    expect(onChange).toHaveBeenLastCalledWith({ ...RUST, glass: 'metal' });
    tap('No hull');
    expect(onChange).toHaveBeenLastCalledWith({ ...RUST, glass: 'none' });
    tap('Open top');
    expect(onChange).toHaveBeenLastCalledWith({ ...RUST, glass: 'open' });
  });

  it('offers the round front window only on an open ship', () => {
    show();
    open('Hull');
    expect(screen.queryByText('Round front window')).toBeNull();
    cleanup();
    const OPEN = { ...RUST, glass: 'open' as const };
    const { onChange } = show(OPEN);
    open('Hull');
    tap('Round front window');
    expect(onChange).toHaveBeenLastCalledWith({ ...OPEN, screen: 'round' });
    cleanup();
    const on = show({ ...OPEN, screen: 'round' });
    open('Hull');
    tap('Round front window');
    expect(on.onChange).toHaveBeenLastCalledWith({ ...OPEN, screen: 'none' });
  });
});

it('leads to the robot that goes with the ship, where there is a way to it', () => {
  const { rerender } = render(<ShipPaint look={DEFAULT_SHIP_LOOK} onChange={() => {}} />);
  expect(screen.queryByRole('link', { name: 'Robot' })).toBeNull();
  rerender(<ShipPaint look={DEFAULT_SHIP_LOOK} onChange={() => {}} robot="/robot-builder" />);
  expect(screen.getByRole('link', { name: 'Robot' }).getAttribute('href')).toBe('/robot-builder');
});
