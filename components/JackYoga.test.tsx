import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { YogaStatus } from '@/components/lake/yoga-scene';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  onStatus: (s: YogaStatus) => void = () => {};
  turn = vi.fn();
  reset = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor() {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
const music = vi.hoisted(() => ({ start: vi.fn(), hear: vi.fn(), dispose: vi.fn() }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/lake/yoga-scene', () => ({ YogaScene: FakeScene }));
vi.mock('@/components/jazz/music', () => ({
  CellarMusic: class {
    start = music.start;
    hear = music.hear;
    dispose = music.dispose;
  },
}));

import JackYoga from './JackYoga';

const mount = async () => {
  render(<JackYoga />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  const s = FakeScene.made[0];
  act(() => s.onStatus({ said: null }));
  return s;
};
const finger = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', id: number, x: number, y = 0) =>
  fireEvent[type](screen.getByTestId('yoga-canvas'), { pointerId: id, clientX: x, clientY: y });

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  for (const f of Object.values(music)) f.mockClear();
});
afterEach(cleanup);

describe("Jack's yoga", () => {
  it('says that it is coming, then shows who says what', async () => {
    render(<JackYoga />);
    expect(screen.getByRole('status').textContent).toBe('Up to the roof');
    await waitFor(() => expect(FakeScene.made).toHaveLength(1));
    const said = { who: 'The coach', text: 'Breathe in!', at: 0, long: 2 };
    act(() => FakeScene.made[0].onStatus({ said }));
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('line').textContent).toBe('The coachBreathe in!');
    act(() => FakeScene.made[0].onStatus({ said: null }));
    expect(screen.queryByTestId('line')).toBeNull();
  });

  it('plays the band at your first tap, and stops when you leave', async () => {
    const s = await mount();
    expect(music.start).not.toHaveBeenCalled();
    fireEvent.pointerDown(window);
    expect(music.start).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'All places' }).getAttribute('href')).toBe(
      '/space-robots/roam',
    );
    cleanup();
    expect(s.dispose).toHaveBeenCalledOnce();
    expect(music.dispose).toHaveBeenCalledOnce();
  });

  it('goes round with one finger and closer with two', async () => {
    const s = await mount();
    finger('pointerMove', 1, 50);
    expect(s.turn).not.toHaveBeenCalled();
    finger('pointerDown', 1, 0);
    finger('pointerMove', 1, 40, 10);
    expect(s.turn).toHaveBeenLastCalledWith(40, 10, 1);
    finger('pointerDown', 2, 140, 10);
    finger('pointerMove', 2, 240, 10);
    expect(s.turn).toHaveBeenLastCalledWith(0, 0, 0.5);
    finger('pointerUp', 2, 240, 10);
    finger('pointerMove', 1, 30, 10);
    expect(s.turn).toHaveBeenLastCalledWith(-10, 0, 1);
  });

  it('goes round with the arrows and closer with the wheel, and back again', async () => {
    const s = await mount();
    expect(screen.queryByRole('button', { name: 'First view' })).toBeNull();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(s.turn.mock.lastCall?.[0]).toBeGreaterThan(0);
    fireEvent.keyDown(window, { key: '+' });
    expect(s.turn.mock.lastCall?.[2]).toBeLessThan(1);
    fireEvent.wheel(screen.getByTestId('yoga-canvas'), { deltaY: 100 });
    expect(s.turn.mock.lastCall?.[2]).toBeGreaterThan(1);
    const n = s.turn.mock.calls.length;
    fireEvent.keyDown(window, { key: 'q' });
    expect(s.turn).toHaveBeenCalledTimes(n);
    fireEvent.click(screen.getByRole('button', { name: 'First view' }));
    expect(s.reset).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'First view' })).toBeNull();
  });

  it('says so when the browser has no WebGL', async () => {
    FakeScene.broken = true;
    render(<JackYoga />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/WebGL/);
  });
});
