import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CellarStatus } from '@/components/jazz/scene';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, run: false };
  onStatus: (s: CellarStatus) => void = () => {};
  onNear: (near: number) => void = () => {};
  heard: () => number | null = () => null;
  tuneAt = () => 7;
  listen = vi.fn();
  roll = vi.fn();
  turnHead = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor() {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
const own = vi.hoisted(() => ({
  start: vi.fn(),
  hear: vi.fn(),
  now: vi.fn(() => 3),
  dispose: vi.fn(),
  at: null as null | (() => number),
}));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/jazz/scene', () => ({ CellarScene: FakeScene }));
vi.mock('@/components/jazz/music', () => ({
  CellarMusic: class {
    constructor(at: () => number) {
      own.at = at;
    }
    start = own.start;
    hear = own.hear;
    now = own.now;
    dispose = own.dispose;
  },
}));

import JazzCellar from './JazzCellar';

const mount = async () => {
  render(<JazzCellar />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return FakeScene.made[0];
};
const show = (s: FakeScene, o: Partial<CellarStatus> = {}) =>
  act(() => s.onStatus({ listening: false, stair: false, ...o }));

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  for (const f of [own.start, own.hear, own.dispose]) f.mockClear();
});
afterEach(cleanup);

describe('the jazz cellar', () => {
  it('says that it is coming, with the way back already there', async () => {
    const s = await mount();
    expect(screen.getByRole('status').textContent).toBe('Down to the jazz cellar');
    const back = screen.getByRole('link', { name: 'All places' });
    expect(back.getAttribute('href')).toBe('/space-robots/roam');
    show(s);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('plays from the first tap on, where the band is, and as loud as you are near', async () => {
    const s = await mount();
    fireEvent.pointerDown(window);
    expect(own.start).toHaveBeenCalled();
    expect(own.at?.()).toBe(7);
    s.onNear(0.4);
    expect(own.hear).toHaveBeenCalledWith(0.4);
    expect(s.heard()).toBe(3);
    cleanup();
    expect(own.dispose).toHaveBeenCalledOnce();
    expect(s.dispose).toHaveBeenCalledOnce();
  });

  it('stops to listen, and gets up again', async () => {
    const s = await mount();
    show(s);
    fireEvent.click(screen.getByRole('button', { name: 'Listen to the band' }));
    expect(s.listen).toHaveBeenCalledWith(true);
    show(s, { listening: true });
    expect(screen.queryByTestId('stick-zone')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Get up' }));
    expect(s.listen).toHaveBeenLastCalledWith(false);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.listen).toHaveBeenCalledTimes(3);
  });

  it('goes up at the stair', async () => {
    const s = await mount();
    show(s, { stair: true });
    expect(screen.getByRole('link', { name: 'Up the stairs' }).getAttribute('href')).toBe(
      '/neon-street?from=cellar',
    );
    expect(screen.queryByRole('button', { name: 'Listen to the band' })).toBeNull();
  });

  it('walks, rolls and looks round, by thumb and by key', async () => {
    const s = await mount();
    show(s);
    const zone = screen.getByTestId('stick-zone');
    fireEvent.pointerDown(zone, { pointerId: 1, clientX: 90, clientY: 300 });
    fireEvent.pointerMove(zone, { pointerId: 1, clientX: 90, clientY: 200 });
    expect(s.pad).toMatchObject({ run: true });
    fireEvent.pointerUp(zone, { pointerId: 1 });
    fireEvent.keyDown(window, { key: 'w' });
    expect(s.pad.y).toBe(1);
    fireEvent.keyUp(window, { key: 'w' });
    expect(s.pad.y).toBe(0);
    fireEvent.keyDown(window, { key: 'w' });
    fireEvent.blur(window);
    expect(s.pad.y).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Roll' }));
    fireEvent.keyDown(window, { code: 'KeyR', key: 'r' });
    expect(s.roll).toHaveBeenCalledTimes(2);
    const canvas = screen.getByTestId('cellar-canvas');
    fireEvent.pointerDown(canvas, { pointerId: 5, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(canvas, { pointerId: 6, clientX: 90, clientY: 90 });
    expect(s.turnHead).not.toHaveBeenCalled();
    fireEvent.pointerMove(canvas, { pointerId: 5, clientX: 30, clientY: 5 });
    expect(s.turnHead).toHaveBeenCalledWith(20, -5);
    fireEvent.pointerUp(canvas, { pointerId: 5 });
    fireEvent.pointerMove(canvas, { pointerId: 5, clientX: 60, clientY: 5 });
    expect(s.turnHead).toHaveBeenCalledOnce();
    fireEvent(window, new Event('resize'));
    expect(s.resize).toHaveBeenCalled();
  });

  it('says so when it cannot be drawn', async () => {
    FakeScene.broken = true;
    render(<JazzCellar />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
