import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SharkStatus } from '@/components/ride/shark-scene';

class FakeScene {
  static made: FakeScene[] = [];
  start = vi.fn();
  static broken = false;
  pad = { x: 0, y: 0, fire: false };
  onStatus: (s: SharkStatus) => void = () => {};
  onEvents = () => {};
  lunge = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor() {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
vi.mock('@/components/ride/shark-scene', () => ({ SharkScene: FakeScene }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));

import MegalodonRide from './MegalodonRide';

async function mount() {
  render(<MegalodonRide />);
  await waitFor(() => expect(FakeScene.made.length).toBe(1));
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  return FakeScene.made[0];
}

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
});
afterEach(cleanup);

describe('MegalodonRide', () => {
  it('says it is getting ready, and has a way back to the places', async () => {
    render(<MegalodonRide />);
    expect(screen.getByRole('status').textContent).toBe('Waking the megalodon');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(screen.getByRole('link', { name: 'All places' }).getAttribute('href')).toBe(
      '/space-robots/roam',
    );
  });

  it('steers with one thumb while the other holds Fire', async () => {
    const s = await mount();
    const stick = screen.getByTestId('ride-stick');
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 80, clientY: 300 });
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: 80, clientY: 200 });
    const fire = screen.getByTestId('fire');
    fireEvent.pointerDown(fire, { pointerId: 2 });
    expect(s.pad).toEqual({ x: 0, y: 1, fire: true });
    fireEvent.pointerUp(stick, { pointerId: 1 });
    expect(s.pad).toEqual({ x: 0, y: 0, fire: true });
    fireEvent.pointerUp(fire, { pointerId: 2 });
    expect(s.pad.fire).toBe(false);
  });

  it('lunges from its button, which dims while the shark rests', async () => {
    const s = await mount();
    const button = screen.getByRole('button', { name: 'Lunge' });
    fireEvent.pointerDown(button);
    expect(s.lunge).toHaveBeenCalledTimes(1);
    act(() => s.onStatus({ pirates: 0, ready: false, say: null }));
    expect(button.getAttribute('aria-disabled')).toBe('true');
  });

  it('counts the pirates and says what happens', async () => {
    const s = await mount();
    act(() => s.onStatus({ pirates: 3, ready: true, say: 'Swallowed.' }));
    expect(screen.getByTestId('pirates-left').textContent).toBe('3 pirates left');
    expect(screen.getByTestId('say').textContent).toBe('Swallowed.');
    act(() => s.onStatus({ pirates: 1, ready: true, say: null }));
    expect(screen.getByTestId('pirates-left').textContent).toBe('1 pirate left');
  });

  it('plays from the keyboard, and lets go when the window is left', async () => {
    const s = await mount();
    for (const key of ['w', 'a', ' ', 'j']) fireEvent.keyDown(window, { key });
    expect(s.pad).toEqual({ x: -1, y: 1, fire: true });
    fireEvent.keyDown(window, { key: 'j', repeat: true });
    expect(s.lunge).toHaveBeenCalledTimes(1);
    fireEvent.keyUp(window, { key: 'a' });
    expect(s.pad.x).toBe(0);
    fireEvent.blur(window);
    expect(s.pad).toEqual({ x: 0, y: 0, fire: false });
  });

  it('says so when there is no WebGL, and tidies up after itself', async () => {
    const s = await mount();
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
    FakeScene.broken = true;
    render(<MegalodonRide />);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/WebGL/));
  });
});
