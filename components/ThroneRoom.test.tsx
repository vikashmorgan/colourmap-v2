import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class FakeScene {
  static made: FakeScene[] = [];
  start = vi.fn();
  static broken = false;
  look = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor() {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
vi.mock('@/components/dali/throne-scene', () => ({ ThroneScene: FakeScene }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));

import ThroneRoom from './ThroneRoom';

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
});
afterEach(cleanup);

describe('ThroneRoom', () => {
  it('says it is on its way, opens, and gives everything back when you go', async () => {
    const { unmount } = render(<ThroneRoom onLeave={() => {}} />);
    expect(screen.getByRole('status').textContent).toBe('Stepping through the paint');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    fireEvent(window, new Event('resize'));
    expect(FakeScene.made[0].resize).toHaveBeenCalled();
    unmount();
    expect(FakeScene.made[0].dispose).toHaveBeenCalled();
  });

  it('looks round by dragging, with one finger at a time', async () => {
    render(<ThroneRoom onLeave={() => {}} />);
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    const [s] = FakeScene.made;
    const canvas = screen.getByTestId('throne-canvas');
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 50, clientY: 10 });
    expect(s.look).not.toHaveBeenCalled();
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerDown(canvas, { pointerId: 2, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(canvas, { pointerId: 2, clientX: 50, clientY: 10 });
    expect(s.look).not.toHaveBeenCalled();
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 100 + window.innerWidth, clientY: 100 });
    expect(s.look).toHaveBeenLastCalledWith(1, 0);
    fireEvent.pointerUp(canvas, { pointerId: 1 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 0, clientY: 0 });
    expect(s.look).toHaveBeenCalledTimes(1);
  });

  it('takes you back by its button or Escape', () => {
    const leave = vi.fn();
    render(<ThroneRoom onLeave={leave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back to Mars' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'a' });
    expect(leave).toHaveBeenCalledTimes(2);
  });

  it('says so, and still lets you out, where it cannot be drawn', async () => {
    FakeScene.broken = true;
    render(<ThroneRoom onLeave={() => {}} back="Back to the ship" />);
    expect((await screen.findByRole('alert')).textContent).toBe(
      'The door would not open on this device.',
    );
    expect(screen.getByRole('button', { name: 'Back to the ship' })).toBeTruthy();
  });
});
