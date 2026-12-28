import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VeloStatus } from '@/components/ride/velo-scene';

class FakeScene {
  static made: FakeScene[] = [];
  start = vi.fn();
  static broken = false;
  pad = { x: 0, y: 0 };
  onStatus: (s: VeloStatus) => void = () => {};
  onEvents = () => {};
  bell = vi.fn();
  hop = vi.fn();
  rockets = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor(
    _c: HTMLCanvasElement,
    readonly opts: { world?: unknown; begin?: unknown; robot?: boolean },
  ) {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
vi.mock('@/components/ride/velo-scene', () => ({ VeloScene: FakeScene }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/ride/land-of', () => ({
  landOf: async (roam: boolean) => () => (roam ? 'mars' : 'dunes'),
}));

vi.mock('@/lib/my-robot', () => ({ meetRobot: async () => null }));

import VeloRide from './VeloRide';

const status = (o: Partial<VeloStatus> = {}): VeloStatus => ({
  wave: 0,
  crabs: 0,
  flown: 0,
  burning: false,
  ready: true,
  say: null,
  ...o,
});

async function mount() {
  render(<VeloRide />);
  await waitFor(() => expect(FakeScene.made.length).toBe(1));
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  return FakeScene.made[0];
}

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
});
afterEach(cleanup);

describe('VeloRide', () => {
  it('says it is getting ready, and can go back to the lizard or to space', async () => {
    render(<VeloRide />);
    expect(screen.getByRole('status').textContent).toBe('Pumping up the tyres');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    const href = (name: string) => screen.getByRole('link', { name }).getAttribute('href');
    expect(href('Lizard')).toBe('/geometry-field/ride');
    expect(href('All places')).toBe('/space-robots/roam');
  });

  it('steers and pedals with the left thumb', async () => {
    const s = await mount();
    const stick = screen.getByTestId('velo-stick');
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 80, clientY: 300 });
    fireEvent.pointerMove(stick, { pointerId: 2, clientX: 0, clientY: 300 });
    expect(s.pad).toEqual({ x: 0, y: 0 });
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: 80, clientY: 200 });
    expect(s.pad.y).toBe(1);
    fireEvent.pointerUp(stick, { pointerId: 1 });
    expect(s.pad).toEqual({ x: 0, y: 0 });
  });

  it('rings, hops and fires the rockets, by button and by key', async () => {
    const s = await mount();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Bell' }));
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyDown(window, { key: ' ', repeat: true });
    expect(s.bell).toHaveBeenCalledTimes(2);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Hop' }));
    fireEvent.keyDown(window, { key: 'j' });
    expect(s.hop).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'Rockets' }));
    fireEvent.keyDown(window, { key: 'Shift' });
    expect(s.rockets).toHaveBeenCalledTimes(2);
    // A finger's own tap counts once, on the way down.
    fireEvent.pointerDown(screen.getByTestId('rockets'), { button: 0 });
    fireEvent.click(screen.getByTestId('rockets'), { detail: 1 });
    expect(s.rockets).toHaveBeenCalledTimes(3);
    act(() => s.onStatus(status({ burning: true, ready: false })));
    expect(screen.getByTestId('rockets')).toHaveProperty('disabled', true);
  });

  it('rides from the keyboard, and lets go when the window is left', async () => {
    const s = await mount();
    for (const key of ['w', 'a']) fireEvent.keyDown(window, { key });
    expect(s.pad).toEqual({ x: -1, y: 1 });
    fireEvent.keyUp(window, { key: 'a' });
    expect(s.pad.x).toBe(0);
    fireEvent.blur(window);
    expect(s.pad).toEqual({ x: 0, y: 0 });
  });

  it('counts the crabs left, then the ones sent flying', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ crabs: 3, say: 'Space crabs! Ring your bell.' })));
    expect(screen.getByTestId('crabs-left').textContent).toBe('3 crabs left');
    expect(screen.getByTestId('say').textContent).toMatch(/bell/);
    act(() => s.onStatus(status({ crabs: 1, flown: 2 })));
    expect(screen.getByTestId('crabs-left').textContent).toBe('1 crab left');
    act(() => s.onStatus(status({ flown: 3 })));
    expect(screen.getByTestId('flown').textContent).toBe('3 sent flying');
  });

  it('shows the keys on a computer, the thumb stick on a touch screen', async () => {
    await mount();
    expect(screen.getByTestId('keys').textContent).toMatch(/Space bell.*Shift rockets/);
    cleanup();
    FakeScene.made = [];
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    await mount();
    expect(screen.getByTestId('stick-hint')).toBeDefined();
    expect(screen.queryByTestId('keys')).toBeNull();
    vi.unstubAllGlobals();
  });

  it('says so when there is no WebGL, and tidies up after itself', async () => {
    const s = await mount();
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
    FakeScene.broken = true;
    render(<VeloRide />);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/WebGL/));
  });
});

describe('VeloRide, roaming freely', () => {
  const roam = { begin: { at: [5, 6] as [number, number], yaw: 1 } };
  it('begins at your spot with all of Mars, and leads back to the rides', async () => {
    render(<VeloRide roam={roam} />);
    await waitFor(() => expect(FakeScene.made.length).toBe(1));
    expect(FakeScene.made[0].opts).toMatchObject({ world: 'mars', begin: roam.begin, robot: true });
    const back = screen.getAllByRole('link', { name: 'Change ride' })[0];
    expect(back.getAttribute('href')).toBe('/space-robots/roam');
    expect(screen.queryByRole('navigation', { name: 'Your ride' })).toBeNull();
  });
});
