import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LabOpts, LabStatus } from '@/components/sky-lab/scene';
import { BENCHES, THEMES } from '@/lib/art/sky-lab';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, run: false };
  onStatus: (s: LabStatus) => void = () => {};
  stop = vi.fn();
  leave = vi.fn();
  roll = vi.fn();
  step = vi.fn();
  push = vi.fn();
  touch = vi.fn();
  choose = vi.fn();
  setWay = vi.fn();
  turnHead = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor(
    _canvas: HTMLCanvasElement,
    readonly opts: LabOpts,
  ) {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/sky-lab/scene', () => ({ LabScene: FakeScene }));

import SkyLab from './SkyLab';

const mount = async () => {
  render(<SkyLab />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return FakeScene.made[0];
};
const show = (s: FakeScene, o: Partial<LabStatus> = {}) =>
  act(() => s.onStatus({ at: null, near: null, theme: 1, ways: BENCHES.map(() => 0), ...o }));
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

describe('the Sky Maps lab', () => {
  it('says that it is coming, with the way back already there', async () => {
    const s = await mount();
    expect(screen.getByRole('status').textContent).toBe('To the Sky Maps lab');
    expect(screen.getByRole('link', { name: 'The compound' }).getAttribute('href')).toBe(
      '/space-robots/sky-compound?room=design',
    );
    show(s);
    expect(screen.queryByRole('status')).toBeNull();
    cleanup();
    expect(s.dispose).toHaveBeenCalledOnce();
  });

  it('opens at the bench in its address', async () => {
    window.history.replaceState(null, '', '/?at=light');
    expect((await mount()).opts.at).toBe(4);
  });

  it('offers what you stand in front of', async () => {
    const s = await mount();
    show(s);
    expect(screen.queryByRole('button', { name: /^Try/ })).toBeNull();
    show(s, { near: 2 });
    press('Try the building');
    show(s, { near: 'table' });
    press('Choose a theme');
    expect(s.stop).toHaveBeenCalledTimes(2);
  });

  it('shows the question of a bench, what is known, and its three ideas', async () => {
    const s = await mount();
    show(s, { at: 0, ways: [1, 0, 0, 0, 0, 0] });
    const [b] = BENCHES;
    expect(screen.getByRole('heading', { name: b.name })).toBeDefined();
    expect(screen.getByText(b.ask)).toBeDefined();
    expect(document.body.textContent).toContain(b.know);
    expect(document.body.textContent).toContain(b.next);
    expect(screen.getByRole('button', { name: 'Two rings' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    press('Spiral');
    expect(s.setWay).toHaveBeenCalledWith(2);
    expect(screen.queryByTestId('stick-zone')).toBeNull();
    press('Step back');
    expect(s.leave).toHaveBeenCalledOnce();
  });

  it('has all eight themes at the table', async () => {
    const s = await mount();
    show(s, { at: 'table', theme: 7 });
    expect(screen.getByRole('heading', { name: 'Calm' })).toBeDefined();
    for (const t of THEMES) press(t.name);
    expect(s.choose.mock.calls.map(([i]) => i)).toEqual([...THEMES.keys()]);
    expect(screen.getByRole('button', { name: 'Calm' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('warms and turns by finger at a bench, and looks round on foot', async () => {
    const s = await mount();
    show(s);
    const canvas = screen.getByTestId('lab-canvas');
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 400));
    const drag = (id: number) => {
      fireEvent.pointerDown(canvas, { pointerId: id, clientX: 100, clientY: 200 });
      fireEvent.pointerMove(canvas, { pointerId: 99, clientX: 0, clientY: 0 });
      fireEvent.pointerMove(canvas, { pointerId: id, clientX: 150, clientY: 100 });
      fireEvent.pointerUp(canvas, { pointerId: id });
    };
    drag(1);
    expect(s.turnHead.mock.calls).toEqual([[50, -100]]);
    expect(s.push).not.toHaveBeenCalled();
    show(s, { at: 3 });
    drag(2);
    expect(s.turnHead).toHaveBeenCalledOnce();
    expect(s.push.mock.calls).toEqual([[50]]);
    expect(s.touch.mock.calls.slice(-3)).toEqual([[{ x: 0, y: 0 }], [{ x: 0.5, y: 0.5 }], [null]]);
  });

  it('works by key too', async () => {
    const s = await mount();
    show(s);
    fireEvent.keyDown(window, { key: 'w' });
    expect(s.pad.y).toBe(1);
    fireEvent.keyUp(window, { key: 'w' });
    expect(s.pad.y).toBe(0);
    fireEvent.keyDown(window, { key: 'w' });
    fireEvent.blur(window);
    expect(s.pad.y).toBe(0);
    for (const key of ['Enter', 'ArrowRight', 'ArrowLeft', 'r', 'Escape'])
      fireEvent.keyDown(window, { key });
    expect(s.stop).toHaveBeenCalledOnce();
    expect(s.step.mock.calls).toEqual([[1], [-1]]);
    expect(s.roll).toHaveBeenCalledOnce();
    expect(s.leave).toHaveBeenCalledOnce();
    fireEvent(window, new Event('resize'));
    expect(s.resize).toHaveBeenCalled();
  });

  it('says so when it cannot be drawn', async () => {
    FakeScene.broken = true;
    render(<SkyLab />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
