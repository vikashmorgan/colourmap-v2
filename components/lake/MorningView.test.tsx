import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class FakeScene {
  turn = vi.fn();
  reset = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
}
const music = vi.hoisted(() => ({ start: vi.fn(), hear: vi.fn(), dispose: vi.fn() }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/jazz/music', () => ({
  CellarMusic: class {
    start = music.start;
    hear = music.hear;
    dispose = music.dispose;
  },
}));

import MorningView from './MorningView';

const view = (make: () => Promise<FakeScene>, open: boolean, more = {}) => (
  <MorningView name="lake" line="Wait" open={open} make={make} leave={<b>Out</b>} {...more}>
    <i>Words</i>
  </MorningView>
);
const mount = async (more = {}) => {
  const s = new FakeScene();
  const make = vi.fn(async () => s);
  const { rerender } = render(view(make, false, more));
  await waitFor(() => expect(make).toHaveBeenCalledOnce());
  await act(async () => {});
  rerender(view(make, true, more));
  expect(make).toHaveBeenCalledOnce();
  return s;
};
const finger = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', id: number, x: number, y = 0) =>
  fireEvent[type](screen.getByTestId('lake-canvas'), { pointerId: id, clientX: x, clientY: y });

beforeEach(() => {
  for (const f of Object.values(music)) f.mockClear();
});
afterEach(cleanup);

describe('the view of a morning', () => {
  it('has the atom until it is open, and what the page puts in it', async () => {
    const make = vi.fn(async () => new FakeScene());
    const { rerender } = render(view(make, false));
    expect(screen.getByRole('status').textContent).toBe('Wait');
    expect(screen.getByText('Words')).toBeTruthy();
    expect(screen.getByText('Out')).toBeTruthy();
    rerender(view(make, true));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('plays the band at your first tap, and puts all away when you leave', async () => {
    const s = await mount();
    expect(music.start).not.toHaveBeenCalled();
    fireEvent.pointerDown(window);
    expect(music.start).toHaveBeenCalled();
    cleanup();
    expect(s.dispose).toHaveBeenCalledOnce();
    expect(music.dispose).toHaveBeenCalledOnce();
  });

  it('leaves the music to somebody else when it is asked to be quiet', async () => {
    await mount({ quiet: true });
    fireEvent.pointerDown(window);
    expect(music.start).not.toHaveBeenCalled();
  });

  it('puts a scene away that comes when you have left', async () => {
    const s = new FakeScene();
    let come = (_: FakeScene) => {};
    const make = vi.fn(
      () =>
        new Promise<FakeScene>((ok) => {
          come = ok;
        }),
    );
    render(view(make, false));
    await waitFor(() => expect(make).toHaveBeenCalled());
    cleanup();
    await act(async () => come(s));
    expect(s.dispose).toHaveBeenCalledOnce();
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
    fireEvent.wheel(screen.getByTestId('lake-canvas'), { deltaY: 100 });
    expect(s.turn.mock.lastCall?.[2]).toBeGreaterThan(1);
    const n = s.turn.mock.calls.length;
    fireEvent.keyDown(window, { key: 'q' });
    expect(s.turn).toHaveBeenCalledTimes(n);
    fireEvent.click(screen.getByRole('button', { name: 'First view' }));
    expect(s.reset).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'First view' })).toBeNull();
  });

  it('says so when there is no WebGL', async () => {
    render(view(() => Promise.reject(new Error('no WebGL')), false));
    expect((await screen.findByRole('alert')).textContent).toMatch(/WebGL/);
  });
});
