import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OutpostStatus } from './outpost-scene';
import type { Score } from './score';

const walking: OutpostStatus = {
  stage: 'in',
  line: null,
  choices: [],
  goal: { name: 'Their fire', far: 90, side: 0 },
};
class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, run: false };
  onStory: (s: OutpostStatus) => void = () => {};
  onStage: (stage: string) => void = () => {};
  answer = vi.fn();
  goOn = vi.fn();
  mouth = vi.fn(() => null);
  roll = vi.fn();
  turnHead = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  told: unknown;
  constructor(_c: HTMLCanvasElement, opts: { told?: string }) {
    if (FakeScene.broken) throw new Error('no WebGL');
    this.told = opts.told;
    FakeScene.made.push(this);
  }
}
vi.mock('./outpost-scene', () => ({ OutpostScene: FakeScene }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));

import StoryOutpost from './StoryOutpost';

const score = { playing: null as string | null, start: vi.fn(), play: vi.fn() };
const calls = { onEnd: vi.fn(), onLeave: vi.fn() };
const mount = async () => {
  render(<StoryOutpost score={score as unknown as Score} told="man" {...calls} />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return FakeScene.made[0];
};
const show = (s: FakeScene, o: Partial<OutpostStatus> = {}) =>
  act(() => s.onStory({ ...walking, ...o }));

beforeEach(() => {
  // Reduced motion: what is said is there at once.
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduced') }));
  FakeScene.made = [];
  FakeScene.broken = false;
  score.playing = null;
  for (const f of [score.start, score.play, calls.onEnd, calls.onLeave]) f.mockClear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('the hidden outpost in the story', () => {
  it('says that it is coming, and then where to go', async () => {
    const s = await mount();
    expect(screen.getByRole('status').textContent).toBe('Into the rocks');
    expect(s.told).toBe('man');
    expect(score.play).toHaveBeenCalledWith('walk');
    show(s);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('goal').textContent).toBe('Their fire90 m');
    // Nothing to shoot, and nothing that shoots.
    expect(screen.queryByTestId('fire')).toBeNull();
    expect(screen.queryByRole('meter')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(calls.onLeave).toHaveBeenCalled();
  });

  it('rolls while you walk, and has no Roll button in a talk', async () => {
    const s = await mount();
    show(s);
    fireEvent.click(screen.getByRole('button', { name: 'Roll' }));
    fireEvent.keyDown(window, { key: 'r' });
    expect(s.roll).toHaveBeenCalledTimes(2);
    show(s, { stage: 'keeper' });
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
    const canvas = screen.getByTestId('outpost-canvas');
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
    show(s, { stage: 'hat', goal: null, line: { text: 'I find people.', who: 'The detective' } });
    expect(screen.getByTestId('line').textContent).toBe('The detectiveI find people.');
    expect(screen.queryByTestId('stick-zone')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Go on' }));
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.goOn).toHaveBeenCalledTimes(2);
    show(s, {
      stage: 'hat',
      goal: null,
      line: { text: 'What did you lose?' },
      choices: [{ id: 'name', text: 'My name.', reply: '' }],
    });
    expect(screen.queryByRole('button', { name: 'Go on' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'My name.' }));
    expect(s.answer).toHaveBeenCalledWith('name');
  });

  it('plays the wide music for the red light, and hands on when it is over', async () => {
    score.playing = 'lights';
    const s = await mount();
    // What plays already is left to play.
    expect(score.play).not.toHaveBeenCalled();
    act(() => s.onStage('light'));
    expect(score.play).toHaveBeenCalledWith('wide');
    expect(calls.onEnd).not.toHaveBeenCalled();
    act(() => s.onStage('over'));
    expect(calls.onEnd).toHaveBeenCalledOnce();
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
  });

  it('says so when it cannot be drawn', async () => {
    FakeScene.broken = true;
    render(<StoryOutpost score={score as unknown as Score} {...calls} />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
