import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoomStatus } from '@/components/music-room/scene';

let status: RoomStatus;
class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, run: false };
  jam = { standing: () => ['now'] };
  onStatus: (s: RoomStatus) => void = () => {};
  onNear: (n: number) => void = () => {};
  onPlay: (n: unknown[]) => void = () => {};
  now = () => status;
  go = vi.fn();
  press = vi.fn(() => true);
  drag = vi.fn();
  release = vi.fn();
  key = vi.fn();
  step = vi.fn();
  roll = vi.fn();
  turnHead = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor() {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
const sound = vi.hoisted(() => {
  const s = { on: false, play: vi.fn(), hear: vi.fn(), rest: vi.fn(), dispose: vi.fn() };
  return {
    ...s,
    start: vi.fn(() => {
      const first = !s.on;
      s.on = true;
      return first;
    }),
    reset: () => {
      s.on = false;
    },
  };
});
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/music-room/scene', () => ({ MusicScene: FakeScene }));
vi.mock('@/components/music-room/sound', () => ({
  RoomSound: class {
    start = sound.start;
    play = sound.play;
    hear = sound.hear;
    rest = sound.rest;
    dispose = sound.dispose;
  },
}));

import MusicRoom from './MusicRoom';

const mount = async () => {
  render(<MusicRoom />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return FakeScene.made[0];
};
const show = (s: FakeScene, o: Partial<RoomStatus> = {}) =>
  act(async () => {
    status = { mode: 'seat', played: false, where: 'hall', ...o };
    s.onStatus(status);
  });

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  vi.clearAllMocks();
  sound.reset();
});
afterEach(cleanup);

describe('the music room', () => {
  it('brings the sound in on your first touch, where they are, then says what you can do', async () => {
    const s = await mount();
    expect(screen.getByRole('status').textContent).toBe('To the music room');
    await show(s);
    expect(screen.getByText('Touch anywhere for the sound')).toBeDefined();
    fireEvent.pointerDown(window);
    expect(sound.play).toHaveBeenCalledWith(['now']);
    fireEvent.pointerDown(window);
    expect(sound.play).toHaveBeenCalledOnce();
    expect(screen.getByText(/Hold an alien to play it/)).toBeDefined();
    await show(s, { played: true });
    expect(screen.queryByText(/Hold an alien/)).toBeNull();
    s.onPlay(['note']);
    expect(sound.play).toHaveBeenLastCalledWith(['note']);
    s.onNear(0.4);
    expect(sound.hear).toHaveBeenCalledWith(0.4);
    fireEvent(document, new Event('visibilitychange'));
    expect(sound.rest).toHaveBeenCalledWith(false);
    cleanup();
    expect(s.dispose).toHaveBeenCalledOnce();
    expect(sound.dispose).toHaveBeenCalledOnce();
  });

  it('gives every finger to the one it touches, and turns your head with the others', async () => {
    const s = await mount();
    await show(s);
    const canvas = screen.getByTestId('music-canvas');
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 4, clientY: 4 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 9, clientY: 4 });
    expect(s.press).toHaveBeenCalledOnce();
    expect(s.drag).toHaveBeenCalled();
    expect(s.turnHead).not.toHaveBeenCalled();
    fireEvent.pointerUp(canvas, { pointerId: 1 });
    expect(s.release).toHaveBeenCalled();
    s.press.mockReturnValue(false);
    fireEvent.pointerDown(canvas, { pointerId: 2, clientX: 4, clientY: 4 });
    fireEvent.pointerMove(canvas, { pointerId: 2, clientX: 9, clientY: 6 });
    expect(s.turnHead).toHaveBeenCalledOnce();
    fireEvent.pointerCancel(canvas, { pointerId: 2 });
    fireEvent.pointerMove(canvas, { pointerId: 2, clientX: 20, clientY: 6 });
    expect(s.turnHead).toHaveBeenCalledOnce();
  });

  it('goes to the film, up on your feet, and back to your seat', async () => {
    const s = await mount();
    await show(s);
    const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
    press('Film');
    press('Walk in');
    await show(s, { mode: 'film' });
    press('Play');
    await show(s, { mode: 'walk' });
    press('Sit and play');
    press('Film');
    expect(s.go.mock.calls.map(([m]) => m)).toEqual(['film', 'walk', 'seat', 'seat', 'film']);
    expect(screen.getByRole('link', { name: 'The compound' }).getAttribute('href')).toBe(
      '/space-robots/sky-compound',
    );
  });

  it('shows you the way into the middle, until you have been there', async () => {
    const s = await mount();
    await show(s, { mode: 'walk', where: 'sand' });
    expect(screen.getByText(/The door is right before you/)).toBeDefined();
    await show(s, { mode: 'walk', where: 'hall' });
    expect(screen.getByText(/into the liquid/)).toBeDefined();
    await show(s, { mode: 'walk', where: 'pool' });
    expect(screen.getByText(/feels your steps/)).toBeDefined();
    fireEvent.pointerDown(window);
    await show(s, { mode: 'walk', where: 'middle' });
    await show(s, { mode: 'walk', where: 'pool' });
    expect(screen.queryByText(/feels your steps/)).toBeNull();
  });

  it('is played by key when you sit, and walked by key when you stand', async () => {
    const s = await mount();
    await show(s);
    fireEvent.keyDown(window, { key: 'd' });
    fireEvent.keyUp(window, { key: 'd' });
    expect(s.key.mock.calls).toEqual([
      [1, true],
      [1, false],
    ]);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(s.step.mock.calls).toEqual([[1], [-1]]);
    expect(s.pad).toMatchObject({ x: 0, y: 0 });
    fireEvent.keyDown(window, { key: 'g' });
    fireEvent.blur(window);
    expect(s.key).toHaveBeenLastCalledWith(2, false);
    await show(s, { mode: 'walk' });
    fireEvent.keyDown(window, { key: 'w' });
    expect(s.pad.y).not.toBe(0);
    fireEvent.keyDown(window, { key: 'r' });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.roll).toHaveBeenCalledOnce();
    expect(s.go).toHaveBeenLastCalledWith('seat');
  });

  it('says so when there is no WebGL', async () => {
    FakeScene.broken = true;
    render(<MusicRoom />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
