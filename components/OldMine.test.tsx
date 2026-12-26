import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const Fake = vi.hoisted(() => {
  class FakeScene {
    static made: FakeScene[] = [];
    static broken = false;
    pad = { x: 0, y: 0, run: false };
    onDeep: (s: number) => void = () => {};
    look = vi.fn();
    resize = vi.fn();
    dispose = vi.fn();
    constructor() {
      if (FakeScene.broken) throw new Error('no WebGL');
      FakeScene.made.push(this);
    }
  }
  return FakeScene;
});
vi.mock('@/components/space/old-mine-scene', () => ({ OldMineScene: Fake }));
vi.mock('@/components/Mothership', async () => ({
  NO_SELECT: {},
  padOf: (k: Set<string>) => ({ x: 0, y: k.has('w') ? 1 : 0, run: k.has('shift') }),
  walkOf: (dx: number, dy: number) => ({ x: dx / 56, y: -dy / 56, run: false }),
}));
vi.mock('@/components/SpaceFlight', () => ({ STICK_REACH: 56 }));

import OldMine from './OldMine';

const opened = async (onLeave?: () => void) => {
  const view = render(<OldMine onLeave={onLeave} />);
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  return { ...view, scene: Fake.made[0], canvas: screen.getByTestId('old-mine-canvas') };
};

beforeEach(() => {
  Fake.made = [];
  Fake.broken = false;
});
afterEach(cleanup);

describe('OldMine', () => {
  it('opens, and gives everything back when you go', async () => {
    const { unmount, scene } = await opened();
    fireEvent(window, new Event('resize'));
    expect(scene.resize).toHaveBeenCalled();
    unmount();
    expect(scene.dispose).toHaveBeenCalled();
  });

  it('says so when the device cannot open it', async () => {
    Fake.broken = true;
    render(<OldMine />);
    expect((await screen.findByRole('alert')).textContent).toContain('would not open');
  });

  it('walks by keys, and stops when the window is left', async () => {
    const { scene } = await opened();
    fireEvent.keyDown(window, { key: 'w' });
    expect(scene.pad.y).toBe(1);
    fireEvent.keyUp(window, { key: 'w' });
    expect(scene.pad.y).toBe(0);
    fireEvent.keyDown(window, { key: 'w' });
    fireEvent.blur(window);
    expect(scene.pad.y).toBe(0);
  });

  it('walks with one thumb while another finger looks round', async () => {
    const { scene, canvas } = await opened();
    const touch = (id: number, x: number, y: number) => ({
      pointerId: id,
      pointerType: 'touch',
      clientX: x,
      clientY: y,
    });
    fireEvent.pointerDown(canvas, touch(1, 60, window.innerHeight - 80));
    fireEvent.pointerDown(canvas, touch(2, window.innerWidth - 60, 200));
    fireEvent.pointerMove(canvas, touch(1, 60, window.innerHeight - 136));
    expect(scene.pad.y).toBe(1);
    expect(scene.look).not.toHaveBeenCalled();
    fireEvent.pointerMove(canvas, touch(2, window.innerWidth - 160, 200));
    expect(scene.look).toHaveBeenCalledTimes(1);
    expect(scene.pad.y).toBe(1);
    fireEvent.pointerUp(canvas, touch(1, 60, window.innerHeight - 136));
    expect(scene.pad.y).toBe(0);
  });

  it('tells you how to walk until you are in', async () => {
    const { scene } = await opened();
    expect(screen.getByTestId('how')).toBeTruthy();
    scene.onDeep(3);
    await waitFor(() => expect(screen.queryByTestId('how')).toBeNull());
  });

  it('goes back to your ship by its button or Escape, or out to Mars', async () => {
    const leave = vi.fn();
    const { unmount } = await opened(leave);
    fireEvent.click(screen.getByRole('button', { name: 'Back to your ship' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(leave).toHaveBeenCalledTimes(2);
    unmount();
    await opened();
    expect(screen.getByRole('link', { name: 'Out to Mars' }).getAttribute('href')).toBe(
      '/space-play',
    );
  });
});
