import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GoalMark, SpaceStatus } from '@/components/space/scene';
import type { BattleEvent } from '@/lib/art/space';

const FakeScene = vi.hoisted(() => {
  return class FakeScene {
    static made: FakeScene[] = [];
    static broken = false;
    start = vi.fn();
    pad = { turn: 0, climb: 0, fire: false, boost: false };
    battle = { crafts: [{ player: true, pos: [10, 20, 30] }] };
    aim: { name: string; pos: number[] } | null = null;
    sound = { start: vi.fn(), duck: vi.fn() };
    onStatus: (s: SpaceStatus) => void = () => {};
    onEvent: (e: BattleEvent) => void = () => {};
    onGoal: (m: GoalMark) => void = () => {};
    roll = vi.fn(() => true);
    strike = vi.fn();
    reset = vi.fn();
    resize = vi.fn();
    dispose = vi.fn();
    constructor(
      _c: HTMLCanvasElement,
      readonly opts: { story: boolean },
    ) {
      if (FakeScene.broken) throw new Error('no WebGL');
      FakeScene.made.push(this);
    }
  };
});
type FakeScene = InstanceType<typeof FakeScene>;
vi.mock('@/components/space/scene', () => ({ SpaceScene: FakeScene, VIEWS: [] }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/space/mars-below', () => ({ MARS_BELOW: { dir: { x: 0, y: 0, z: 1 } } }));

import StoryFight, { OFF_FOR, POINT_AWAY, TIMES } from './StoryFight';

const down = vi.fn();
const leave = vi.fn();
async function mount() {
  render(<StoryFight onDown={down} onLeave={leave} />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return FakeScene.made[0];
}
const tell = (s: FakeScene, hp: number, kills: number) =>
  act(() => s.onStatus({ hp, kills } as SpaceStatus));
const mark = (o: Partial<GoalMark>): GoalMark => ({
  visible: true,
  x: 50,
  y: 50,
  name: 'The way through',
  range: 1500,
  edge: false,
  ...o,
});

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  down.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('the fight above Mars', () => {
  it('counts pirates, shows the way after three, and goes down there in gold and light', async () => {
    const s = await mount();
    expect(s.opts.story).toBe(true);
    tell(s, 180, 1);
    expect(screen.getByText('1 of 3')).toBeTruthy();
    expect(screen.getByRole('meter').getAttribute('value')).toBe('1');
    act(() => s.onEvent({ type: 'travel' } as BattleEvent));
    expect(s.strike).not.toHaveBeenCalled();
    tell(s, 90, 3);
    expect(screen.getByRole('meter').getAttribute('value')).toBe('0.5');
    expect(s.aim?.pos).toEqual([10, 20, 30 + POINT_AWAY]);
    act(() => s.onGoal(mark({})));
    expect(screen.getByTestId('goal').textContent).toBe('The way through, 1500 m');
    vi.useFakeTimers();
    act(() => s.onGoal(mark({ range: 200 })));
    act(() => s.onGoal(mark({ visible: false })));
    expect(s.strike).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Fire' })).toBeNull();
    act(() => vi.advanceTimersByTime(TIMES.spin * 1000));
    expect(screen.getByTestId('light').style.opacity).toBe('1');
    expect(down).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(TIMES.light * 1000));
    expect(down).toHaveBeenCalledOnce();
  });

  it('says what to do, and how, until the first pirate is down', async () => {
    const s = await mount();
    expect(screen.getByTestId('task').textContent).toBe('Shoot down three pirates0 of 3');
    expect(screen.getByTestId('how').textContent).toBe(
      'Fly at the pirate in the ring and hold Space.',
    );
    tell(s, 100, 1);
    expect(screen.queryByTestId('how')).toBeNull();
    tell(s, 100, 3);
    expect(screen.getByTestId('task').textContent).toBe('Fly into the ring');
  });

  it('tells a thumb where the buttons are', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('coarse') }));
    await mount();
    expect(screen.getByTestId('how').textContent).toMatch(/left thumb steers.*hold Fire/);
    vi.unstubAllGlobals();
  });

  it('has a roll for whatever jumps onto the ship, and says so', async () => {
    const s = await mount();
    tell(s, 100, 1);
    vi.useFakeTimers();
    act(() => s.onEvent({ type: 'boarders', what: 'leap', count: 2, roll: true }));
    expect(screen.getByTestId('how').textContent).toMatch(/onto your ship. Press R to roll/);
    const roll = screen.getByRole('button', { name: 'Roll' });
    fireEvent.pointerDown(roll);
    expect(s.roll).toHaveBeenLastCalledWith(1);
    fireEvent.pointerDown(roll);
    expect(s.roll).toHaveBeenLastCalledWith(-1);
    fireEvent.keyDown(window, { code: 'ArrowRight' });
    fireEvent.keyDown(window, { code: 'KeyR', key: 'r' });
    expect(s.roll).toHaveBeenLastCalledWith(1);
    act(() => s.onEvent({ type: 'boarders', what: 'off', count: 2, roll: true }));
    expect(screen.getByTestId('how').textContent).toBe('They are off.');
    act(() => vi.advanceTimersByTime(OFF_FOR * 1000));
    expect(screen.queryByTestId('how')).toBeNull();
  });

  it('takes a dive into the planet as having got there', async () => {
    const s = await mount();
    tell(s, 100, 3);
    act(() => s.onEvent({ type: 'travel' } as BattleEvent));
    expect(s.strike).toHaveBeenCalledOnce();
  });

  it('begins again when the pirates get you', async () => {
    const s = await mount();
    vi.useFakeTimers();
    tell(s, 100, 1);
    tell(s, 0, 1);
    tell(s, 0, 1);
    expect(screen.getByText('No. That is not how it went.')).toBeTruthy();
    act(() => vi.advanceTimersByTime(TIMES.again * 1000));
    expect(s.reset).toHaveBeenCalledOnce();
    tell(s, 100, 0);
    expect(screen.getByText('0 of 3')).toBeTruthy();
  });

  it('flies by thumb, buttons and keys', async () => {
    const s = await mount();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Fire' }), { pointerId: 1 });
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Boost' }), { pointerId: 2 });
    expect(s.pad).toMatchObject({ fire: true, boost: true });
    const zone = screen.getByTestId('stick-zone');
    fireEvent.pointerDown(zone, { pointerId: 3, clientX: 90, clientY: 300 });
    fireEvent.pointerMove(zone, { pointerId: 3, clientX: 190, clientY: 300 });
    expect(s.pad.turn).toBeGreaterThan(0.9);
    fireEvent.keyDown(window, { code: 'ArrowLeft' });
    fireEvent.keyDown(window, { code: 'KeyW' });
    fireEvent.keyDown(window, { code: 'KeyZ' });
    expect(s.pad).toMatchObject({ turn: -1, climb: 1 });
    fireEvent.keyUp(window, { code: 'KeyW' });
    expect(s.pad.climb).toBe(0);
    fireEvent.blur(window);
    expect(s.pad.turn).toBe(0);
    fireEvent.pointerDown(window);
    expect(s.sound.start).toHaveBeenCalled();
  });

  it('takes the player’s own keys, and lets you leave', async () => {
    localStorage.setItem('games.keys', '{"storyFight":{"boost":"KeyB"}}');
    const s = await mount();
    expect(screen.getByTestId('keys').textContent).toBe(
      'WASD or arrows steer · Space fire · B boost · R roll',
    );
    fireEvent.keyDown(window, { code: 'KeyB', key: 'b' });
    expect(s.pad.boost).toBe(true);
    localStorage.removeItem('games.keys');
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Leave' }));
    expect(leave).toHaveBeenCalledOnce();
  });

  it('says so when it cannot be drawn, and leaves nothing running', async () => {
    const s = await mount();
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
    FakeScene.broken = true;
    render(<StoryFight onDown={down} onLeave={leave} />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
