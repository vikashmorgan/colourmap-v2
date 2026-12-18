import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { made, FakeScene } = vi.hoisted(() => {
  const made: InstanceType<typeof FakeScene>[] = [];
  class FakeScene {
    pad = { mx: 0, mz: 0, block: false };
    onStatus: (s: unknown) => void = () => {};
    onEvent = () => {};
    reset = vi.fn();
    start = vi.fn();
    resize = vi.fn();
    dispose = vi.fn();
    keyDown = vi.fn();
    keyUp = vi.fn();
    press = vi.fn();
    constructor() {
      made.push(this);
    }
  }
  return { made, FakeScene };
});

vi.mock('@/components/arena/scene', () => ({ ArenaScene: FakeScene }));

import Arena, { stickVector, verdict } from './Arena';

afterEach(cleanup);

beforeEach(() => {
  made.length = 0;
});

describe('stickVector', () => {
  it('ignores a tiny wobble in the middle', () => {
    expect(stickVector(3, -4)).toEqual({ x: 0, y: 0 });
  });
  it('grows with the drag and tops out at full speed', () => {
    expect(stickVector(32, 0).x).toBeCloseTo(0.5);
    const far = stickVector(300, 400);
    expect(Math.hypot(far.x, far.y)).toBeCloseTo(1);
    expect(far.y).toBeGreaterThan(far.x);
  });
});

describe('verdict', () => {
  const you = { hp: 50, maxHp: 160, kills: 1 };
  const base = {
    you,
    left: {},
    strongest: {},
    counter: false,
    winner: null,
    wave: 2,
    waveComing: false,
    arriving: false,
  };
  it('says nothing while a wave is being fought', () => {
    expect(verdict(base, false)).toBeNull();
  });
  it('names the wave while it marches in', () => {
    expect(verdict({ ...base, arriving: true }, false)).toEqual({ text: 'Wave 2', over: false });
  });
  it('says when a wave is cleared and the next is coming', () => {
    expect(verdict({ ...base, waveComing: true }, false)).toEqual({
      text: 'Wave 2 cleared · wave 3 coming',
      over: false,
    });
  });
  it('tells you which wave you fell on', () => {
    expect(verdict({ ...base, you: { ...you, hp: 0 } }, false)).toEqual({
      text: 'You fell on wave 2',
      over: true,
    });
  });
  it('names the last team standing in Watch', () => {
    expect(verdict({ ...base, you: null, winner: 'goblins', wave: null }, true)).toEqual({
      text: 'Goblins win the ring',
      over: true,
    });
  });
});

describe('Arena', () => {
  it('starts a fight and hands keys to the ring', () => {
    render(<Arena />);
    const scene = made[0];
    expect(scene.start).toHaveBeenCalled();
    expect(scene.reset).toHaveBeenCalledWith(false);
    fireEvent.keyDown(window, { code: 'KeyJ' });
    fireEvent.keyUp(window, { code: 'KeyJ' });
    expect(scene.keyDown).toHaveBeenCalledWith('KeyJ');
    expect(scene.keyUp).toHaveBeenCalledWith('KeyJ');
  });

  it('switches to Watch and back', () => {
    render(<Arena />);
    const scene = made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Watch' }));
    expect(scene.reset).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('button', { name: 'Slash' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Fight' }));
    expect(scene.reset).toHaveBeenLastCalledWith(false);
  });

  it('keeps the thumb controls off a keyboard screen', () => {
    render(<Arena />);
    expect(screen.queryByRole('button', { name: 'Slash' })).toBeNull();
    expect(screen.getByText(/J slash/)).toBeDefined();
  });

  it('brings in the thumb controls as soon as the screen is touched', () => {
    render(<Arena />);
    act(() => {
      window.dispatchEvent(new Event('touchstart'));
    });
    expect(screen.getByRole('button', { name: 'Slash' })).toBeDefined();
    expect(screen.getByTestId('thumb-stick')).toBeDefined();
    expect(screen.queryByText(/J slash/)).toBeNull();
  });

  it('moves you with the thumb stick and stops when the thumb lifts', () => {
    render(<Arena />);
    act(() => {
      window.dispatchEvent(new Event('touchstart'));
    });
    const scene = made[0];
    const pad = screen.getByTestId('thumb-stick');
    fireEvent.pointerDown(pad, { pointerId: 1, clientX: 100, clientY: 500 });
    fireEvent.pointerMove(pad, { pointerId: 1, clientX: 300, clientY: 500 });
    expect(scene.pad.mx).toBeCloseTo(1);
    expect(scene.pad.mz).toBeCloseTo(0);
    fireEvent.pointerUp(pad, { pointerId: 1 });
    expect(scene.pad.mx).toBe(0);
  });

  it('sends the on-screen buttons to the ring', () => {
    render(<Arena />);
    act(() => {
      window.dispatchEvent(new Event('touchstart'));
    });
    const scene = made[0];
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Slash' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Heavy' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Roll left' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Hop back' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Roll right' }));
    expect(scene.press.mock.calls.map((c) => c[0])).toEqual([
      'slash',
      'heavy',
      'left',
      'back',
      'right',
    ]);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Block' }));
    expect(scene.pad.block).toBe(true);
    fireEvent.pointerUp(screen.getByRole('button', { name: 'Block' }));
    expect(scene.pad.block).toBe(false);
  });

  it('shows the result and starts again', () => {
    render(<Arena />);
    const scene = made[0];
    act(() =>
      scene.onStatus({
        you: { hp: 0, maxHp: 160, kills: 3 },
        left: { goblins: 2 },
        strongest: { goblins: 1 },
        counter: false,
        winner: null,
        wave: 4,
        waveComing: false,
        arriving: false,
      }),
    );
    expect(screen.getByRole('status').textContent).toMatch(/You fell on wave 4/);
    expect(screen.getByText('Wave 4')).toBeDefined();
    expect(screen.getByText(/3 down/)).toBeDefined();
    expect(screen.getByText(/Rusty 0 \/ 160/)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Fight again' }));
    expect(scene.reset).toHaveBeenLastCalledWith(false);
  });

  it('cleans up when it leaves', () => {
    const { unmount } = render(<Arena />);
    unmount();
    expect(made[0].dispose).toHaveBeenCalled();
  });

  it('shows the strongest level standing in each team', () => {
    render(<Arena />);
    const scene = made[0];
    act(() =>
      scene.onStatus({
        you: { hp: 120.6, maxHp: 160, kills: 0 },
        left: { goblins: 2, lizards: 1 },
        strongest: { goblins: 1, lizards: 3 },
        counter: false,
        winner: null,
        wave: 7,
        waveComing: false,
        arriving: false,
      }),
    );
    expect(screen.getByText(/Lv III/)).toBeDefined();
    expect(screen.queryByText(/Lv I$/)).toBeNull();
    expect(screen.getByText(/Rusty 121 \/ 160/)).toBeDefined();
  });

  it('tells you when a counter is ready', () => {
    render(<Arena />);
    const scene = made[0];
    act(() =>
      scene.onStatus({
        you: { hp: 100, maxHp: 160, kills: 0 },
        left: {},
        strongest: {},
        counter: true,
        winner: null,
        wave: 2,
        waveComing: false,
        arriving: false,
      }),
    );
    expect(screen.getByRole('note').textContent).toMatch(/Counter/);
  });
});
