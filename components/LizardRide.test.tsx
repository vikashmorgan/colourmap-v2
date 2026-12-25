import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RideStatus } from '@/components/ride/scene';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, fire: false };
  onStatus: (s: RideStatus) => void = () => {};
  onEvents = () => {};
  act = vi.fn();
  gather = vi.fn();
  leap = vi.fn();
  swapGun = vi.fn();
  standUp = vi.fn();
  kickflip = vi.fn(() => false);
  resize = vi.fn();
  dispose = vi.fn();
  constructor() {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
vi.mock('@/components/ride/scene', () => ({ RideScene: FakeScene }));

import LizardRide from './LizardRide';

const status = (o: Partial<RideStatus> = {}): RideStatus => ({
  riding: true,
  action: null,
  gun: 'ray',
  up: false,
  flip: false,
  crabs: 0,
  say: null,
  ...o,
});

async function mount() {
  render(<LizardRide />);
  await waitFor(() => expect(FakeScene.made.length).toBe(1));
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  return FakeScene.made[0];
}

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
});
afterEach(cleanup);

describe('LizardRide', () => {
  it('says it is getting ready, then hands over the reins', async () => {
    render(<LizardRide />);
    expect(screen.getByRole('status').textContent).toBe('Saddling the lizard');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(screen.getByRole('link', { name: 'Space' }).getAttribute('href')).toBe(
      '/geometry-field/space',
    );
  });

  it('steers with one thumb while the other holds Fire', async () => {
    const s = await mount();
    const stick = screen.getByTestId('ride-stick');
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 80, clientY: 300 });
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: 80, clientY: 200 });
    expect(s.pad.y).toBe(1);
    const fire = screen.getByTestId('fire');
    fireEvent.pointerDown(fire, { pointerId: 2 });
    expect(s.pad).toEqual({ x: 0, y: 1, fire: true });
    fireEvent.pointerUp(stick, { pointerId: 1 });
    expect(s.pad).toEqual({ x: 0, y: 0, fire: true });
    fireEvent.pointerUp(fire, { pointerId: 2 });
    expect(s.pad.fire).toBe(false);
  });

  it('leaps, changes gun, and gets off and on from its buttons', async () => {
    const s = await mount();
    const leap = screen.getByTestId('leap');
    fireEvent.pointerDown(leap);
    expect(s.gather).toHaveBeenCalledTimes(1);
    expect(s.leap).not.toHaveBeenCalled();
    fireEvent.pointerUp(leap);
    expect(s.leap).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('gun'));
    expect(s.swapGun).toHaveBeenCalled();
    expect(screen.queryByTestId('action')).toBeNull();
    act(() => s.onStatus(status({ action: 'off' })));
    fireEvent.click(screen.getByRole('button', { name: 'Get off' }));
    expect(s.act).toHaveBeenCalled();
    act(() => s.onStatus(status({ riding: false, action: 'on' })));
    expect(screen.getByRole('button', { name: 'Climb on' })).toBeDefined();
    expect(screen.queryByTestId('leap')).toBeNull();
  });

  it('stands the lizard up, and turns a leap into a kickflip', async () => {
    const s = await mount();
    fireEvent.click(screen.getByRole('button', { name: 'Stand up' }));
    fireEvent.keyDown(window, { key: 'r' });
    expect(s.standUp).toHaveBeenCalledTimes(2);
    act(() => s.onStatus(status({ up: true })));
    expect(screen.getByRole('button', { name: 'Down on all fours' })).toBeDefined();
    // In the air the leap button is the flip's, and gathers no new leap.
    s.kickflip.mockReturnValue(true);
    act(() => s.onStatus(status({ flip: true })));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Flip' }));
    fireEvent.keyDown(window, { key: 'j' });
    expect(s.kickflip).toHaveBeenCalledTimes(2);
    expect(s.gather).not.toHaveBeenCalled();
    act(() => s.onStatus(status({ riding: false })));
    expect(screen.queryByTestId('stand')).toBeNull();
  });

  it('counts the crabs and says what happens', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ crabs: 3, say: 'Space crabs!' })));
    expect(screen.getByTestId('crabs-left').textContent).toBe('3 crabs left');
    expect(screen.getByTestId('say').textContent).toBe('Space crabs!');
    act(() => s.onStatus(status({ crabs: 1 })));
    expect(screen.getByTestId('crabs-left').textContent).toBe('1 crab left');
  });

  it('plays from the keyboard, and lets go when the window is left', async () => {
    const s = await mount();
    for (const key of ['w', 'a', ' ', 'j', 'g', 'e']) fireEvent.keyDown(window, { key });
    expect(s.pad).toEqual({ x: -1, y: 1, fire: true });
    for (const f of [s.gather, s.swapGun, s.act]) expect(f).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 'j', repeat: true });
    expect(s.gather).toHaveBeenCalledTimes(1);
    expect(s.leap).not.toHaveBeenCalled();
    fireEvent.keyUp(window, { key: 'j' });
    expect(s.leap).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 'Shift' });
    fireEvent.keyUp(window, { key: 'a' });
    expect(s.pad.x).toBe(0);
    fireEvent.blur(window);
    expect(s.leap).toHaveBeenCalledTimes(2);
    expect(s.pad).toEqual({ x: 0, y: 0, fire: false });
  });

  it('says so when there is no WebGL, and tidies up after itself', async () => {
    const s = await mount();
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
    FakeScene.broken = true;
    render(<LizardRide />);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/WebGL/));
  });
});
