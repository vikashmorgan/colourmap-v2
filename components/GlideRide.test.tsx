import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GlideStatus } from '@/components/ride/glide-scene';
import type { ShipStatus } from '@/components/ride/ship-scene';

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
/** The ship has no dash: its boost is held. */
class FakeShip {
  static made: FakeShip[] = [];
  pad = { x: 0, y: 0, boost: false, fire: false };
  onStatus: (s: ShipStatus) => void = () => {};
  start = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor() {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeShip.made.push(this);
  }
}
vi.mock('@/components/ride/glide-scene', () => ({ GlideScene: FakeScene }));
vi.mock('@/components/ride/ship-scene', () => ({ ShipScene: FakeShip }));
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
  FakeShip.made = [];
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

  it('your ship: boost and fire are held, with the keys or with a thumb', async () => {
    render(<GlideRide on="ship" begin={begin} />);
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    const [s] = FakeShip.made;
    fireEvent.keyDown(window, { code: 'KeyW', key: 'w' });
    fireEvent.keyDown(window, { code: 'ShiftLeft', key: 'Shift' });
    fireEvent.keyDown(window, { code: 'Space', key: ' ' });
    expect(s.pad).toEqual({ x: 0, y: 1, boost: true, fire: true });
    fireEvent.blur(window);
    expect(s.pad).toEqual({ x: 0, y: 0, boost: false, fire: false });
    fireEvent.pointerDown(screen.getByTestId('boost'), { pointerId: 1 });
    fireEvent.pointerDown(screen.getByTestId('fire'), { pointerId: 2 });
    expect(s.pad).toMatchObject({ boost: true, fire: true });
    fireEvent.pointerUp(screen.getByTestId('fire'), { pointerId: 2 });
    expect(s.pad).toMatchObject({ boost: true, fire: false });
    act(() => s.onStatus({ speed: 3240, height: 850, boosting: true }));
    expect(screen.getByTestId('speed').textContent).toBe('3240 km/h850 m up');
    expect(screen.queryByTestId('climb')).toBeNull();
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
