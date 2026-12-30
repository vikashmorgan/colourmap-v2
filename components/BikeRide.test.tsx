import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BikeStatus } from '@/components/ride/bike-scene';
import type { BikeEvent } from '@/lib/art/bike-ride';
import type { BikeId } from '@/lib/art/bikes';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0 };
  onStatus: (s: BikeStatus) => void = () => {};
  onEvents: (e: BikeEvent[]) => void = () => {};
  onRun = () => {};
  leap = vi.fn();
  fire = vi.fn();
  mount = vi.fn();
  resize = vi.fn();
  start = vi.fn();
  dispose = vi.fn();
  constructor(
    _canvas: HTMLCanvasElement,
    readonly opts: { bike: BikeId; world?: unknown; begin?: unknown },
  ) {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
vi.mock('@/components/ride/bike-scene', () => ({ BikeScene: FakeScene }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/ride/land-of', () => ({
  landOf: async (roam: boolean) => () => (roam ? 'mars' : 'dunes'),
}));
vi.mock('@/lib/my-robot', () => ({ meetRobot: async () => null }));

// The garage has a test of its own: here it only hands over a bike.
vi.mock('@/components/ride/BikeGarage', () => ({
  default: (p: { bike: BikeId; go: string; onGo: (id: BikeId) => void; leave: ReactNode }) => (
    <section data-testid="garage" data-bike={p.bike}>
      <button type="button" onClick={() => p.onGo(p.bike)}>
        {p.go}
      </button>
      <button type="button" onClick={() => p.onGo('nomad')}>
        Take the Nomad
      </button>
      {p.leave}
    </section>
  ),
}));

import { standing } from '@/lib/art/stand-still';
import BikeRide from './BikeRide';

const status = (o: Partial<BikeStatus> = {}): BikeStatus => ({
  speed: 0,
  burning: false,
  ready: true,
  way: { name: 'Rebel town', far: 340, turn: 10 },
  door: null,
  ...o,
});
const press = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }));

async function mount(pick = 'Ride') {
  render(<BikeRide />);
  press(pick);
  await waitFor(() => expect(FakeScene.made.length).toBe(1));
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  return FakeScene.made[0];
}

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  window.localStorage.clear();
});
afterEach(cleanup);

describe('BikeRide', () => {
  it('begins in the garage, and makes the dunes once you ride out', async () => {
    render(<BikeRide />);
    expect(screen.getByTestId('garage').dataset.bike).toBe('racer');
    expect(screen.queryByRole('status')).toBeNull();
    expect(standing()).toBe(true);
    window.localStorage.setItem('ride.bike', 'nomad');
    press('Take the Nomad');
    expect(screen.getByRole('status').textContent).toBe('Warming up the jets');
    await waitFor(() => expect(FakeScene.made.length).toBe(1));
    expect(FakeScene.made[0].opts.bike).toBe('nomad');
    expect(screen.queryByTestId('garage')).toBeNull();
    expect(screen.getByText('THE NOMAD')).toBeDefined();
    expect(standing()).toBe(false);
  });

  it('goes back to the garage and rides on where it was, in the new paint', async () => {
    window.localStorage.setItem('ride.bike', 'cruiser');
    const s = await mount();
    press('Change bike');
    expect(screen.getByTestId('garage').dataset.bike).toBe('cruiser');
    expect(standing()).toBe(true);
    press('Ride on');
    expect(s.mount).toHaveBeenLastCalledWith('cruiser');
    expect(FakeScene.made).toHaveLength(1);
    expect(standing()).toBe(false);
  });

  it('can go over to the lizard, the spaceship, or all places', async () => {
    await mount();
    const href = (name: string) => screen.getByRole('link', { name }).getAttribute('href');
    expect(href('Lizard')).toBe('/geometry-field/ride');
    expect(href('Spaceship')).toBe('/space-play');
    expect(href('All places')).toBe('/space-robots/roam');
  });

  it('steers with the left thumb', async () => {
    const s = await mount();
    const stick = screen.getByTestId('bike-stick');
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 80, clientY: 300 });
    fireEvent.pointerMove(stick, { pointerId: 2, clientX: 0, clientY: 300 });
    expect(s.pad).toEqual({ x: 0, y: 0 });
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: 80, clientY: 200 });
    expect(s.pad.y).toBe(1);
    fireEvent.pointerUp(stick, { pointerId: 1 });
    expect(s.pad).toEqual({ x: 0, y: 0 });
  });

  it('leaps and boosts by button and by key, and rides from the keyboard', async () => {
    const s = await mount();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Leap' }));
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyDown(window, { key: ' ', repeat: true });
    expect(s.leap).toHaveBeenCalledTimes(2);
    press('Boost');
    fireEvent.keyDown(window, { key: 'Shift' });
    expect(s.fire).toHaveBeenCalledTimes(2);
    act(() => s.onStatus(status({ burning: true, ready: false })));
    expect(screen.getByTestId('boost')).toHaveProperty('disabled', true);
    for (const key of ['w', 'a']) fireEvent.keyDown(window, { key });
    expect(s.pad).toEqual({ x: -1, y: 1 });
    fireEvent.blur(window);
    expect(s.pad).toEqual({ x: 0, y: 0 });
  });

  it('tells your speed and the way to a town, then opens its door', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ speed: 158 })));
    expect(screen.getByTestId('speed').textContent).toBe('158 km/h');
    expect(screen.getByTestId('way').textContent).toBe('Rebel town, 340 m');
    act(() => s.onStatus(status({ way: { name: 'Rebel town', far: 1240, turn: 0 } })));
    expect(screen.getByTestId('way').textContent).toBe('Rebel town, 1.2 km');
    const door = { id: 'rebel', name: 'The hidden outpost', href: '/x', at: [0, 0] } as const;
    act(() => s.onStatus(status({ door: door as never })));
    expect(screen.getByTestId('door').textContent).toBe('Go into the hidden outpost');
  });

  it('tells of a landing for a moment', async () => {
    const s = await mount();
    vi.useFakeTimers();
    act(() => s.onEvents([{ type: 'landing', clean: true, secs: 1.4, did: ['flip'] }]));
    expect(screen.getByTestId('feat').textContent).toMatch(/^Backflip, 1.4 s/);
    act(() => void vi.advanceTimersByTime(2500));
    expect(screen.getByTestId('feat').textContent).toBe('');
    vi.useRealTimers();
  });

  it('shows the keys on a computer, the thumb stick on a touch screen', async () => {
    await mount();
    expect(screen.getByTestId('keys').textContent).toMatch(/Space leap.*Shift boost/);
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
    render(<BikeRide />);
    press('Ride');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/WebGL/));
  });
});

describe('BikeRide, roaming freely', () => {
  const roam = { begin: { at: [5, 6] as [number, number], yaw: 1 } };
  it('begins at your spot with all of Mars, and leads back to the rides', async () => {
    render(<BikeRide roam={roam} />);
    press('Ride');
    await waitFor(() => expect(FakeScene.made.length).toBe(1));
    expect(FakeScene.made[0].opts).toMatchObject({ world: 'mars', begin: roam.begin });
    const back = screen.getAllByRole('link', { name: 'Change ride' })[0];
    expect(back.getAttribute('href')).toBe('/space-robots/roam');
    expect(screen.queryByRole('navigation', { name: 'Your ride' })).toBeNull();
  });
});
