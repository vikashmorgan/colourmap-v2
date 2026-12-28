import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GlideStatus } from '@/components/ride/glide-scene';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, climb: false };
  onStatus: (s: GlideStatus) => void = () => {};
  start = vi.fn();
  dash = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor(
    _c: HTMLCanvasElement,
    readonly opts: Record<string, unknown>,
  ) {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
vi.mock('@/components/ride/glide-scene', () => ({ GlideScene: FakeScene }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/ride/land-of', () => ({
  landOf: async (roam: boolean) => () => (roam ? 'mars' : 'dunes'),
}));
vi.mock('@/components/SpaceFlight', async (real) => ({
  ...(await real<object>()),
  storage: () => null,
  loadSpaceDesign: () => ({}),
}));

import GlideRide from './GlideRide';

const begin = { at: [5, 6] as [number, number], yaw: 1 };
async function mount() {
  render(<GlideRide on="megalodon" begin={begin} />);
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  return FakeScene.made[0];
}
beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
});
afterEach(cleanup);

describe('GlideRide', () => {
  it('opens your ride at your spot over all of Mars, and leads back to the rides', async () => {
    render(<GlideRide on="megalodon" begin={begin} />);
    expect(screen.getByRole('status').textContent).toBe('Waking the megalodon');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    const [s] = FakeScene.made;
    expect(s.opts).toMatchObject({ on: 'megalodon', begin, world: 'mars' });
    expect(s.start).toHaveBeenCalled();
    const back = screen.getByRole('link', { name: 'Change ride' });
    expect(back.getAttribute('href')).toBe('/space-robots/roam');
  });

  it('flies with the keys, and lets go when you leave the window', async () => {
    const s = await mount();
    fireEvent.keyDown(window, { code: 'KeyW', key: 'w' });
    fireEvent.keyDown(window, { code: 'Space', key: ' ' });
    expect(s.pad).toEqual({ x: 0, y: 1, climb: true });
    fireEvent.keyDown(window, { code: 'ShiftLeft', key: 'Shift' });
    expect(s.dash).toHaveBeenCalledTimes(1);
    fireEvent.blur(window);
    expect(s.pad).toEqual({ x: 0, y: 0, climb: false });
  });

  it('flies with two thumbs: a stick, and Climb held', async () => {
    const s = await mount();
    const climb = screen.getByTestId('climb');
    fireEvent.pointerDown(climb, { pointerId: 2 });
    const stick = screen.getByTestId('glide-stick');
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 80, clientY: 300 });
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: 80, clientY: 200 });
    expect(s.pad).toEqual({ x: 0, y: 1, climb: true });
    fireEvent.pointerUp(climb, { pointerId: 2 });
    fireEvent.pointerUp(stick, { pointerId: 1 });
    expect(s.pad).toEqual({ x: 0, y: 0, climb: false });
  });

  it('shows the speed, and rests the dash', async () => {
    const s = await mount();
    act(() => s.onStatus({ speed: 128, ready: false, dashing: false }));
    expect(screen.getByTestId('speed').textContent).toBe('128 km/h');
    expect((screen.getByTestId('dash') as HTMLButtonElement).disabled).toBe(true);
  });

  it('says so without a graphics card, and tidies up when you leave', async () => {
    FakeScene.broken = true;
    render(<GlideRide on="ship" begin={begin} />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/WebGL/);
    cleanup();
    FakeScene.broken = false;
    const s = await mount();
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
  });
});
