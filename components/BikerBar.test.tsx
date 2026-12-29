import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BikerBarStatus } from '@/components/biker-bar/scene';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, run: false };
  onStatus: (s: BikerBarStatus) => void = () => {};
  onNear: (near: number) => void = () => {};
  heard: () => number | null = () => null;
  now = () => ({ sitting: false, hole: false, juke: this.juke });
  juke = false;
  play = vi.fn();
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
  kick: vi.fn(() => 1),
}));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/biker-bar/scene', () => ({ BikerBarScene: FakeScene }));
vi.mock('@/components/biker-bar/music', () => ({
  JukeMusic: class {
    start = own.start;
    kick = own.kick;
    hear = own.hear;
    now = own.now;
    dispose = own.dispose;
  },
}));

import BikerBar from './BikerBar';

const mount = async () => {
  render(<BikerBar />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return FakeScene.made[0];
};
const show = (s: FakeScene, o: Partial<BikerBarStatus> = {}) =>
  act(() => s.onStatus({ sitting: false, hole: false, juke: false, ...o }));

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  for (const f of [own.start, own.hear, own.dispose, own.kick]) f.mockClear();
});
afterEach(cleanup);

describe('the bikers’ bar', () => {
  it('says that it is coming, with the way back already there', async () => {
    const s = await mount();
    expect(screen.getByRole('status').textContent).toBe('Into the bikers’ bar');
    const back = screen.getByRole('link', { name: 'All places' });
    expect(back.getAttribute('href')).toBe('/space-robots/roam');
    show(s);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('plays from the first tap on, as loud as you are near', async () => {
    const s = await mount();
    fireEvent.pointerDown(window);
    expect(own.start).toHaveBeenCalled();
    s.onNear(0.4);
    expect(own.hear).toHaveBeenCalledWith(0.4);
    expect(s.heard()).toBe(3);
    cleanup();
    expect(own.dispose).toHaveBeenCalledOnce();
    expect(s.dispose).toHaveBeenCalledOnce();
  });

  it('sits down to look at it all, and gets up again', async () => {
    const s = await mount();
    show(s);
    fireEvent.click(screen.getByRole('button', { name: 'Take a seat' }));
    expect(s.listen).toHaveBeenCalledWith(true);
    show(s, { sitting: true });
    expect(screen.queryByTestId('stick-zone')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Get up' }));
    expect(s.listen).toHaveBeenLastCalledWith(false);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.listen).toHaveBeenCalledTimes(3);
  });

  it('kicks the jukebox, by button and by key, and reads the label', async () => {
    const s = await mount();
    s.juke = true;
    show(s, { juke: true });
    expect(screen.queryByRole('button', { name: 'Take a seat' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Kick the jukebox' }));
    expect(own.kick).toHaveBeenCalledOnce();
    expect(s.play).toHaveBeenCalledWith(1);
    expect(screen.getByText('Last One Parked')).toBeDefined();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(own.kick).toHaveBeenCalledTimes(2);
    expect(s.listen).not.toHaveBeenCalled();
    // Walked away meanwhile: nothing to kick.
    s.juke = false;
    fireEvent.click(screen.getByRole('button', { name: 'Kick the jukebox' }));
    expect(own.kick).toHaveBeenCalledTimes(2);
  });

  it('goes out at the hole', async () => {
    const s = await mount();
    show(s, { hole: true });
    expect(screen.getByRole('link', { name: 'Out to the town' }).getAttribute('href')).toBe(
      '/rebel-town?from=bar',
    );
    expect(screen.queryByRole('button', { name: 'Take a seat' })).toBeNull();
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
    const canvas = screen.getByTestId('biker-bar-canvas');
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
    render(<BikerBar />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
