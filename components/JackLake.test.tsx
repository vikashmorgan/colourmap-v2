import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LakeStatus } from '@/components/lake/scene';
import type { Score as ScoreType } from '@/components/story/score';

const walking: LakeStatus = {
  stage: 'in',
  line: null,
  choices: [],
  goal: { name: 'The house on the lake', far: 60, side: 0 },
};
class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, run: false };
  onStatus: (s: LakeStatus) => void = () => {};
  answer = vi.fn();
  goOn = vi.fn();
  mouth = vi.fn(() => null);
  roll = vi.fn();
  turnHead = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor(
    _c: HTMLCanvasElement,
    readonly opts: { told?: string; who?: string },
  ) {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
const own = vi.hoisted(() => ({ start: vi.fn(), play: vi.fn(), dispose: vi.fn() }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/lake/scene', () => ({ LakeScene: FakeScene }));
vi.mock('@/components/story/score', () => ({
  Score: class {
    start = own.start;
    play = own.play;
    dispose = own.dispose;
  },
}));

import JackLake, { type LakeMount } from './JackLake';

const mount = async (props: LakeMount = {}) => {
  render(<JackLake {...props} />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return FakeScene.made[0];
};
const show = (s: FakeScene, o: Partial<LakeStatus> = {}) =>
  act(() => s.onStatus({ ...walking, ...o }));

beforeEach(() => {
  // Reduced motion: what is said is there at once.
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduced') }));
  FakeScene.made = [];
  FakeScene.broken = false;
  for (const f of Object.values(own)) f.mockClear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Jack\u2019s lake', () => {
  it('says that it is coming, and then where to go', async () => {
    const s = await mount({ told: 'man', who: 'lantern' });
    expect(screen.getByRole('status').textContent).toBe('Out to the lake');
    expect(s.opts).toMatchObject({ told: 'man', who: 'lantern' });
    show(s);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('goal').textContent).toBe('The house on the lake60 m');
  });

  it('alone goes back to space, with music of its own', async () => {
    const s = await mount();
    show(s);
    expect(screen.getByRole('link', { name: 'Leave' }).getAttribute('href')).toBe(
      '/geometry-field/space',
    );
    expect(own.play).toHaveBeenCalledWith('lights');
    fireEvent.pointerDown(window);
    expect(own.start).toHaveBeenCalled();
    show(s, { stage: 'free', goal: null });
    expect(screen.queryByRole('button', { name: 'Go on' })).toBeNull();
    cleanup();
    expect(own.dispose).toHaveBeenCalledOnce();
    expect(s.dispose).toHaveBeenCalledOnce();
  });

  it('in a story leaves and goes on where the story says, and lets its music play', async () => {
    const score = { start: vi.fn(), play: vi.fn(), dispose: vi.fn() };
    const [onLeave, onDone] = [vi.fn(), vi.fn()];
    const s = await mount({ score: score as unknown as ScoreType, onLeave, onDone });
    show(s);
    expect(score.play).toHaveBeenCalledWith('lights');
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(onLeave).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Go on' })).toBeNull();
    // After his talk you look round as long as you like, and then go on.
    show(s, { stage: 'free', goal: null });
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByTestId('stick-zone')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Go on' }));
    expect(onDone).toHaveBeenCalledOnce();
    cleanup();
    expect(score.dispose).not.toHaveBeenCalled();
  });

  it('rolls, by button and by key', async () => {
    const s = await mount();
    show(s);
    fireEvent.click(screen.getByRole('button', { name: 'Roll' }));
    fireEvent.keyDown(window, { code: 'KeyR', key: 'r' });
    expect(s.roll).toHaveBeenCalledTimes(2);
    show(s, { stage: 'jack', goal: null });
    expect(screen.queryByRole('button', { name: 'Roll' })).toBeNull();
  });

  it('walks and runs, by thumb and by key, and turns your head', async () => {
    const s = await mount();
    show(s);
    const zone = screen.getByTestId('stick-zone');
    fireEvent.pointerDown(zone, { pointerId: 1, clientX: 90, clientY: 300 });
    fireEvent.pointerMove(zone, { pointerId: 1, clientX: 90, clientY: 200 });
    expect(s.pad).toMatchObject({ run: true });
    expect(s.pad.y).toBeGreaterThan(0.9);
    fireEvent.pointerUp(zone, { pointerId: 1 });
    expect(s.pad.y).toBe(0);
    fireEvent.keyDown(window, { key: 'w' });
    expect(s.pad.y).toBe(1);
    fireEvent.keyUp(window, { key: 'w' });
    expect(s.pad.y).toBe(0);
    fireEvent.keyDown(window, { key: 'w' });
    fireEvent.blur(window);
    expect(s.pad.y).toBe(0);
    const canvas = screen.getByTestId('lake-canvas');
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

  it('shows who speaks, goes on when you ask, and waits for an answer', async () => {
    const s = await mount();
    show(s, { stage: 'jack', goal: null, line: { text: 'So.', who: 'Crocodile Jack' } });
    expect(screen.getByTestId('line').textContent).toBe('Crocodile JackSo.');
    expect(screen.queryByTestId('stick-zone')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Go on' }));
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.goOn).toHaveBeenCalledTimes(2);
    show(s, {
      stage: 'jack',
      goal: null,
      line: { text: 'What did you lose?' },
      choices: [{ id: 'name', text: 'My name.', reply: '' }],
    });
    expect(screen.queryByRole('button', { name: 'Go on' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'My name.' }));
    expect(s.answer).toHaveBeenCalledWith('name');
  });

  it('says so when it cannot be drawn', async () => {
    FakeScene.broken = true;
    render(<JackLake />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
