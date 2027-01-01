import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TownStatus } from '@/components/town/scene';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  side: string;
  who: string;
  pad = { x: 0, y: 0, run: false };
  onStatus: (s: TownStatus & { door?: string }) => void = () => {};
  turned: [number, number][] = [];
  disposed = false;
  resize = vi.fn();
  roll = vi.fn();
  sit = vi.fn();
  talk = vi.fn();
  goOn = vi.fn();
  answer = vi.fn();
  mouth = vi.fn(() => null);
  constructor(
    _c: HTMLCanvasElement,
    readonly opts: { side: string; who: string; helper?: unknown },
  ) {
    if (FakeScene.broken) throw new Error('no WebGL');
    this.side = opts.side;
    this.who = opts.who;
    FakeScene.made.push(this);
  }
  setWho(who: string) {
    this.who = who;
  }
  turnHead(dx: number, dy: number) {
    this.turned.push([dx, dy]);
  }
  dispose() {
    this.disposed = true;
  }
}
vi.mock('@/components/town/scene', () => ({ TownScene: FakeScene }));
vi.mock('@/components/neon/scene', () => ({
  NeonScene: class extends FakeScene {
    constructor(c: HTMLCanvasElement, opts: { who: string }) {
      super(c, { side: 'neon', who: opts.who });
    }
  },
}));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));

import { BIKERS_DOOR } from '@/lib/art/faction-towns';
import { clearMine, DEFAULT_SMALL } from '@/lib/art/small-robots';
import TownWalk from './TownWalk';

async function mount(side: 'rebel' | 'pirate' | 'neon' = 'rebel') {
  const view = render(<TownWalk side={side} />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return { ...view, scene: FakeScene.made[0] };
}

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  sessionStorage.clear();
});
afterEach(cleanup);

describe('walking through a town', () => {
  it('says where you are going until it is built, then where you stand', async () => {
    const { scene } = await mount();
    expect(screen.getByRole('status').textContent).toContain('Rebel town');
    act(() => scene.onStatus({ ready: true, part: 'The market' }));
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('part').textContent).toBe('The market');
  });

  it('offers the way into the bikers’ bar only where you stand before it', async () => {
    const { scene } = await mount();
    act(() => scene.onStatus({ ready: true, part: 'The arena' }));
    expect(screen.queryByRole('link', { name: 'Into the bikers’ bar' })).toBeNull();
    act(() => scene.onStatus({ ready: true, part: BIKERS_DOOR }));
    const way = screen.getByRole('link', { name: 'Into the bikers’ bar' });
    expect(way.getAttribute('href')).toBe('/space-robots/biker-bar');
  });

  it('rolls, by button and by key, once a press', async () => {
    const { scene } = await mount();
    act(() => scene.onStatus({ ready: true, part: 'The market' }));
    fireEvent.click(screen.getByRole('button', { name: 'Roll' }));
    fireEvent.keyDown(window, { key: 'r' });
    fireEvent.keyDown(window, { key: 'r', repeat: true });
    expect(scene.roll).toHaveBeenCalledTimes(2);
  });

  it('offers a reading before the fortune teller, shows what she says, and lets you get up', async () => {
    const { scene } = await mount();
    act(() => scene.onStatus({ ready: true, part: 'The street' }));
    expect(screen.queryByRole('button', { name: 'Read my future' })).toBeNull();
    const part = 'The fortune teller';
    act(() => scene.onStatus({ ready: true, part, teller: { reads: false, says: '' } }));
    fireEvent.click(screen.getByRole('button', { name: 'Read my future' }));
    expect(scene.sit).toHaveBeenCalledTimes(1);
    const says = 'I see a man with a horn.';
    act(() => scene.onStatus({ ready: true, part, teller: { reads: true, says } }));
    expect(screen.getByTestId('fortune').textContent).toBe(says);
    // Sitting, there is nothing to roll.
    expect(screen.queryByRole('button', { name: 'Roll' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Get up' }));
    fireEvent.keyDown(window, { key: 'e' });
    fireEvent.keyDown(window, { key: 'e', repeat: true });
    expect(scene.sit).toHaveBeenCalledTimes(3);
  });

  it('lets you talk to the Twins at the gate, with nothing else on the picture meanwhile', async () => {
    const { scene } = await mount();
    const part = 'The gate';
    const quiet = { talks: false, line: null, choices: [] };
    act(() => scene.onStatus({ ready: true, part: 'The street' }));
    expect(screen.queryByRole('button', { name: 'Talk to the twins' })).toBeNull();
    act(() => scene.onStatus({ ready: true, part, twins: quiet }));
    fireEvent.click(screen.getByRole('button', { name: 'Talk to the twins' }));
    fireEvent.keyDown(window, { key: 'e' });
    expect(scene.talk).toHaveBeenCalledTimes(2);
    const line = { who: 'Dusk', text: 'Stop there.' };
    act(() => scene.onStatus({ ready: true, part, twins: { talks: true, line, choices: [] } }));
    expect(screen.getByTestId('line').textContent).toBe('DuskStop there.');
    expect(screen.queryByRole('button', { name: 'Roll' })).toBeNull();
    expect(screen.queryByTestId('walk-stick')).toBeNull();
    // First the rest of his words, then the next ones.
    fireEvent.click(screen.getByRole('button', { name: 'Go on' }));
    fireEvent.click(screen.getByRole('button', { name: 'Go on' }));
    expect(scene.goOn).toHaveBeenCalledTimes(1);
  });

  it('takes your small robot along once a mine is cleared', async () => {
    window.localStorage.removeItem('drive.smallRobot');
    expect((await mount()).scene.opts.helper).toBeNull();
    cleanup();
    FakeScene.made = [];
    clearMine();
    expect((await mount()).scene.opts.helper).toEqual(DEFAULT_SMALL);
    window.localStorage.removeItem('drive.smallRobot');
  });

  it('leads to the other town and to Space', async () => {
    await mount('pirate');
    expect(screen.getByRole('heading').textContent).toBe('Pirate town');
    expect(screen.getByRole('link', { name: 'Rebel town' }).getAttribute('href')).toBe(
      '/rebel-town',
    );
    expect(screen.getByRole('link', { name: 'All places' }).getAttribute('href')).toBe(
      '/space-robots/roam',
    );
  });

  it('opens the neon street the same way', async () => {
    const { scene } = await mount('neon');
    expect(scene.side).toBe('neon');
    expect(screen.getByRole('heading').textContent).toBe('Neon street');
    expect(screen.getByRole('status').textContent).toContain('Neon street');
    act(() => scene.onStatus({ ready: true, part: 'The saxophone' }));
    expect(screen.getByTestId('part').textContent).toBe('The saxophone');
    expect(screen.queryByRole('link', { name: 'Build a robot' })).toBeNull();
  });

  it('goes down to the jazz cellar, but only from its arch', async () => {
    const { scene } = await mount('neon');
    const link = () => screen.queryByRole('link', { name: 'Down to the jazz cellar' });
    act(() => scene.onStatus({ ready: true, part: 'The jazz court' }));
    expect(link()).toBeNull();
    act(() => scene.onStatus({ ready: true, part: 'The jazz court', door: 'cellar' }));
    expect(link()?.getAttribute('href')).toBe('/space-robots/jazz-cellar');
  });

  it('goes into the restaurant of the neon street, but only from its door', async () => {
    const { scene } = await mount('neon');
    const link = () => screen.queryByRole('link', { name: 'Into the restaurant' });
    act(() => scene.onStatus({ ready: true, part: 'The hotel' }));
    expect(link()).toBeNull();
    act(() => scene.onStatus({ ready: true, part: 'The hotel', door: 'restaurant' }));
    expect(link()?.getAttribute('href')).toBe('/space-robots/mafia-restaurant');
  });

  it('leads from the Rebel town, and only from there, to the robot builder', async () => {
    await mount();
    expect(screen.getByRole('link', { name: 'Build a robot' }).getAttribute('href')).toBe(
      '/robot-builder',
    );
    cleanup();
    await mount('pirate');
    expect(screen.queryByRole('link', { name: 'Build a robot' })).toBeNull();
  });

  it('walks with the thumb stick and stands still when you let go', async () => {
    const { scene } = await mount();
    const stick = screen.getByTestId('walk-stick');
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 80, clientY: 500 });
    fireEvent.pointerMove(stick, { pointerId: 2, clientX: 80, clientY: 300 });
    expect(scene.pad.y).toBe(0);
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: 80, clientY: 380 });
    expect(scene.pad.y).toBeGreaterThan(0.9);
    expect(scene.pad.run).toBe(true);
    fireEvent.pointerUp(stick, { pointerId: 1 });
    expect(scene.pad).toEqual({ x: 0, y: 0, run: false });
  });

  it('turns your head with the other finger while you walk', async () => {
    const { scene } = await mount();
    fireEvent.pointerDown(screen.getByTestId('walk-stick'), {
      pointerId: 1,
      clientX: 80,
      clientY: 500,
    });
    const picture = screen.getByTestId('town-canvas');
    fireEvent.pointerDown(picture, { pointerId: 2, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(picture, { pointerId: 2, clientX: 320, clientY: 190 });
    fireEvent.pointerMove(picture, { pointerId: 2, clientX: 330, clientY: 190 });
    fireEvent.pointerUp(picture, { pointerId: 2 });
    fireEvent.pointerMove(picture, { pointerId: 2, clientX: 400, clientY: 190 });
    expect(scene.turned).toEqual([
      [20, -10],
      [10, 0],
    ]);
  });

  it('walks with the keys, and lets go of them when the window is left', async () => {
    const { scene } = await mount();
    fireEvent.keyDown(window, { key: 'w' });
    fireEvent.keyDown(window, { key: 'Shift' });
    expect(scene.pad).toEqual({ x: 0, y: 1, run: true });
    fireEvent.keyUp(window, { key: 'Shift' });
    expect(scene.pad.run).toBe(false);
    fireEvent.blur(window);
    expect(scene.pad.y).toBe(0);
  });

  it('swaps who you are', async () => {
    const { scene } = await mount();
    expect(scene.who).toBe('yellow');
    fireEvent.click(screen.getByRole('button', { name: 'Play as the detective' }));
    expect(scene.who).toBe('detective');
    fireEvent.click(screen.getByRole('button', { name: 'Play as Lantern' }));
    expect(scene.who).toBe('lantern');
    fireEvent.click(screen.getByRole('button', { name: 'Play as your robot' }));
    expect(scene.who).toBe('yellow');
  });

  it('lets go of a town when you leave it for the other', async () => {
    const { scene, rerender } = await mount();
    rerender(<TownWalk side="pirate" />);
    await waitFor(() => expect(FakeScene.made).toHaveLength(2));
    expect(scene.disposed).toBe(true);
    expect(FakeScene.made[1].side).toBe('pirate');
  });

  it('says so when it cannot open', async () => {
    FakeScene.broken = true;
    render(<TownWalk side="rebel" />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });

  it('waits behind the atom, but behind its own sand when you rode here', () => {
    const { unmount } = render(<TownWalk side="rebel" />);
    expect(screen.getByTestId('atom')).toBeDefined();
    unmount();
    render(<TownWalk side="rebel" fromTrail />);
    expect(screen.queryByTestId('atom')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Walking to the Rebel town…');
  });
});
