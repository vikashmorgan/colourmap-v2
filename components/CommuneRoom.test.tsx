import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InsideStatus } from '@/components/insides/scene';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, run: false };
  onStatus: (s: InsideStatus) => void = () => {};
  onNear: (near: number) => void = () => {};
  lookAround = vi.fn();
  roll = vi.fn();
  turnHead = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly opts: { room: string },
  ) {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/insides/scene', () => ({ InsideScene: FakeScene }));
const sound = vi.hoisted(() => ({
  rooms: [] as string[],
  start: vi.fn(),
  hear: vi.fn(),
  dispose: vi.fn(),
}));
vi.mock('@/components/insides/room-sound', () => ({
  RoomSound: class {
    start = sound.start;
    hear = sound.hear;
    dispose = sound.dispose;
    constructor(room: string) {
      sound.rooms.push(room);
    }
  },
}));

import CommuneRoom from './CommuneRoom';

const mount = async () => {
  render(<CommuneRoom room="works" />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return FakeScene.made[0];
};
const show = (s: FakeScene, o: Partial<InsideStatus> = {}) =>
  act(() => s.onStatus({ looking: false, door: false, ...o }));

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
});
afterEach(cleanup);

describe('a room of the communists', () => {
  it('says that it is coming, with the way back already there', async () => {
    const s = await mount();
    expect(screen.getByRole('status').textContent).toBe('The factory');
    const back = screen.getByRole('link', { name: 'All places' });
    expect(back.getAttribute('href')).toBe('/space-robots/roam');
    show(s);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('gives everything back when you leave', async () => {
    const s = await mount();
    cleanup();
    expect(s.dispose).toHaveBeenCalledOnce();
  });

  it('sounds from your first tap or key, until you leave', async () => {
    sound.start.mockClear();
    sound.dispose.mockClear();
    const s = await mount();
    s.onNear(0.4);
    expect(sound.hear).toHaveBeenCalledWith(0.4);
    expect(sound.rooms.at(-1)).toBe('works');
    expect(sound.start).not.toHaveBeenCalled();
    fireEvent.pointerUp(window);
    fireEvent.keyDown(window, { key: 'w' });
    expect(sound.start).toHaveBeenCalledTimes(2);
    cleanup();
    expect(sound.dispose).toHaveBeenCalledOnce();
    fireEvent.pointerUp(window);
    expect(sound.start).toHaveBeenCalledTimes(2);
  });

  it('stops to look around, and walks on again', async () => {
    const s = await mount();
    show(s);
    fireEvent.click(screen.getByRole('button', { name: 'Look around' }));
    expect(s.lookAround).toHaveBeenCalledWith(true);
    show(s, { looking: true });
    expect(screen.queryByTestId('stick-zone')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Walk on' }));
    expect(s.lookAround).toHaveBeenLastCalledWith(false);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.lookAround).toHaveBeenCalledTimes(3);
  });

  it('opens the room that was asked for, and goes on to the next at its door', async () => {
    const s = await mount();
    expect(s.opts.room).toBe('works');
    show(s, { door: true });
    const on = screen.getByRole('link', { name: 'On to the launch station' });
    expect(on.getAttribute('href')).toBe('/space-robots/commune/pit');
    expect(screen.queryByRole('button', { name: 'Look around' })).toBeNull();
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
    const canvas = screen.getByTestId('room-canvas');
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
    render(<CommuneRoom room="works" />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
