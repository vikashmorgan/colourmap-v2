import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RestaurantStatus } from '@/components/restaurant/scene';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, run: false };
  onStatus: (s: RestaurantStatus) => void = () => {};
  onNear: (near: number) => void = () => {};
  sitting = false;
  now = () => ({ sitting: this.sitting, door: false, left: 5 });
  sit = vi.fn();
  eat = vi.fn();
  roll = vi.fn();
  turnHead = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor() {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
const own = vi.hoisted(() => ({ start: vi.fn(), hear: vi.fn(), dispose: vi.fn(), tune: '' }));
vi.mock('@/components/jazz/music', () => ({
  CellarMusic: class {
    constructor(_at: unknown, _make: unknown, _get: unknown, tune: { file: string }) {
      own.tune = tune.file;
    }
    start = own.start;
    hear = own.hear;
    dispose = own.dispose;
  },
}));
vi.mock('@/components/restaurant/scene', () => ({ RestaurantScene: FakeScene }));

import MafiaRestaurant from './MafiaRestaurant';

const mount = async () => {
  render(<MafiaRestaurant />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return FakeScene.made[0];
};
const show = (s: FakeScene, o: Partial<RestaurantStatus> = {}) =>
  act(() => s.onStatus({ sitting: false, door: false, left: 5, ...o }));

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  own.start.mockClear();
});
afterEach(cleanup);

describe('the restaurant of the mafia', () => {
  it('says that it is coming, with the way back already there', async () => {
    const s = await mount();
    expect(screen.getByRole('status').textContent).toBe('A table at the back');
    const back = screen.getByRole('link', { name: 'All places' });
    expect(back.getAttribute('href')).toBe('/space-robots/roam');
    show(s);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('sits down, eats, orders another plate and gets up', async () => {
    const s = await mount();
    show(s);
    fireEvent.click(screen.getByRole('button', { name: 'Sit down' }));
    expect(s.sit).toHaveBeenLastCalledWith(true);
    show(s, { sitting: true });
    expect(screen.queryByTestId('stick-zone')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Eat' }));
    expect(s.eat).toHaveBeenCalledOnce();
    show(s, { sitting: true, left: 0 });
    fireEvent.click(screen.getByRole('button', { name: 'Another plate' }));
    expect(s.eat).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'Get up' }));
    expect(s.sit).toHaveBeenLastCalledWith(false);
  });

  it('does the same by the Enter key', async () => {
    const s = await mount();
    show(s);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.sit).toHaveBeenCalledWith(true);
    s.sitting = true;
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.eat).toHaveBeenCalledOnce();
    expect(s.sit).toHaveBeenCalledOnce();
  });

  it('plays the waltz from the first tap on, as loud as the kitchen is near', async () => {
    const s = await mount();
    expect(own.tune).toBe('/sounds/bars/kitchen-waltz.mp3');
    expect(own.start).not.toHaveBeenCalled();
    fireEvent.pointerDown(window);
    expect(own.start).toHaveBeenCalled();
    s.onNear(0.4);
    expect(own.hear).toHaveBeenCalledWith(0.4);
  });

  it('puts everything away when you leave', async () => {
    const s = await mount();
    cleanup();
    expect(s.dispose).toHaveBeenCalledOnce();
    expect(own.dispose).toHaveBeenCalled();
  });

  it('goes out at the door', async () => {
    const s = await mount();
    show(s, { door: true });
    expect(screen.getByRole('link', { name: 'Back to the street' }).getAttribute('href')).toBe(
      '/neon-street?from=restaurant',
    );
    expect(screen.queryByRole('button', { name: 'Sit down' })).toBeNull();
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
    const canvas = screen.getByTestId('restaurant-canvas');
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
    render(<MafiaRestaurant />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
