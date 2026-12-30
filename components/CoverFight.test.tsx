import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CoverStatus } from '@/components/cover/scene';

class FakeScene {
  static made: FakeScene[] = [];
  static fail = false;
  pad = { x: 0, y: 0, fire: false };
  ready = Promise.resolve();
  fight = { stage: 1, yours: -1, on: true, robots: [], bolts: [], second: null };
  now = {} as CoverStatus;
  turn = vi.fn();
  freeze = vi.fn();
  crouch = vi.fn();
  punch = vi.fn();
  other = vi.fn();
  choose = vi.fn();
  back = vi.fn();
  go = vi.fn();
  again = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  onStatus: (s: CoverStatus) => void = () => {};
  onEvents: (e: unknown[]) => void = () => {};
  constructor(
    _c: HTMLCanvasElement,
    readonly opts: { stage: number; who?: string },
  ) {
    if (FakeScene.fail) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
  status() {
    return this.now;
  }
  tell(s: CoverStatus) {
    this.now = s;
    this.onStatus(s);
  }
}
vi.mock('@/components/cover/scene', () => ({ CoverScene: FakeScene, coverLand: () => ({}) }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
const audio = vi.hoisted(() => ({
  start: vi.fn(),
  play: vi.fn(),
  still: vi.fn(),
  dispose: vi.fn(),
}));
vi.mock('@/components/cover/sound', () => ({
  CoverAudio: class {
    start = audio.start;
    play = audio.play;
    still = audio.still;
    dispose = audio.dispose;
  },
}));
const music = vi.hoisted(() => ({
  start: vi.fn(),
  follow: vi.fn(),
  listen: vi.fn(),
  dispose: vi.fn(),
}));
vi.mock('@/components/tower/music', () => ({
  TowerMusic: class {
    start = music.start;
    follow = music.follow;
    listen = music.listen;
    dispose = music.dispose;
  },
}));

import CoverFight, { type CoverMount, crouchWord, hintOf, sameLook } from './CoverFight';

const status = (o: Partial<CoverStatus> = {}): CoverStatus => ({
  life: 1,
  shots: 1,
  filling: false,
  charge: 1,
  canFreeze: true,
  hidden: true,
  behind: true,
  low: false,
  full: false,
  slides: false,
  cover: false,
  close: false,
  laser: false,
  chest: 'shut',
  second: null,
  over: 'none',
  tower: 'theirs',
  ...o,
});
const second: NonNullable<CoverStatus['second']> = {
  mode: 'choose',
  marks: [{ part: 'heart', x: 0.5, y: 0.5, chance: 0.6, picked: 0 }],
  kind: 'hat',
  life: 1,
  of: 1,
  at: 0,
  left: 3,
  picks: [],
  now: 0,
  word: null,
};
async function mount(onDone?: () => void, more: CoverMount = {}) {
  render(<CoverFight onDone={onDone} {...more} />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  const scene = FakeScene.made[0];
  await act(async () => scene.tell(status()));
  return scene;
}

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.fail = false;
  vi.clearAllMocks();
});
afterEach(cleanup);

describe('the way up to the tower', () => {
  it('holds Fire, and lets go', async () => {
    const s = await mount();
    const fire = screen.getByRole('button', { name: 'Fire' });
    fireEvent.pointerDown(fire, { pointerId: 1, clientX: 10, clientY: 10 });
    expect(s.pad.fire).toBe(true);
    fireEvent.pointerUp(fire, { pointerId: 1 });
    expect(s.pad.fire).toBe(false);
  });

  it('takes the player’s own keys, and shows them', async () => {
    localStorage.setItem('games.keys', '{"cover":{"fire":"KeyG","freeze":"KeyR"}}');
    const s = await mount();
    expect(screen.getByTestId('keys').textContent).toBe(
      'WASD or arrows walk · G fire · C crouch · E punch · R freeze',
    );
    fireEvent.keyDown(window, { code: 'KeyG', key: 'g' });
    expect(s.pad.fire).toBe(true);
    fireEvent.keyUp(window, { code: 'KeyG', key: 'g' });
    expect(s.pad.fire).toBe(false);
    fireEvent.keyDown(window, { code: 'KeyR', key: 'r' });
    expect(s.freeze).toHaveBeenCalledOnce();
    localStorage.removeItem('games.keys');
    // The numbers and Esc of the long second come through as they are.
    await act(async () => s.tell(status({ second })));
    fireEvent.keyDown(window, { code: 'Digit2', key: '2' });
    expect(s.choose).toHaveBeenCalledWith('heart');
    fireEvent.keyDown(window, { code: 'Escape', key: 'Escape' });
    expect(s.back).toHaveBeenCalledOnce();
  });

  it('turns his head with the right thumb', async () => {
    const s = await mount();
    const aim = screen.getByTestId('aim');
    fireEvent.pointerDown(aim, { pointerId: 2, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(aim, { pointerId: 2, clientX: 140, clientY: 90 });
    expect(s.turn.mock.calls[0][0]).toBeLessThan(0);
    expect(s.turn.mock.calls[0][1]).toBeGreaterThan(0);
  });

  it('crouches only by its button or key, which says what it will do', async () => {
    const s = await mount();
    fireEvent.click(screen.getByRole('button', { name: 'Crouch' }));
    fireEvent.keyDown(window, { key: 'c' });
    expect(s.crouch).toHaveBeenCalledTimes(2);
    await act(async () => s.tell(status({ cover: true })));
    expect(screen.getByRole('button', { name: 'Hide' })).toBeTruthy();
    expect(crouchWord(status({ low: true, cover: true }))).toBe('Stand');
  });

  it('shows Punch only with somebody near', async () => {
    const s = await mount();
    expect(screen.queryByRole('button', { name: 'Punch' })).toBeNull();
    await act(async () => s.tell(status({ close: true })));
    fireEvent.click(screen.getByRole('button', { name: 'Punch' }));
    fireEvent.keyDown(window, { key: 'e' });
    expect(s.punch).toHaveBeenCalledTimes(2);
  });

  it('keeps the stretch you have come to, also with somebody left behind you', async () => {
    const onStage = vi.fn();
    const s = await mount(undefined, { onStage });
    await act(async () => s.onEvents([{ type: 'reach', stage: 2 }]));
    await act(async () => s.onEvents([{ type: 'reach', stage: 1 }]));
    expect(onStage.mock.calls).toEqual([[2]]);
    await act(async () => s.onEvents([{ type: 'armed' }]));
    expect(screen.getByTestId('stage').textContent).toBe('The ray gun');
  });

  it('freezes only when there is somebody to hit', async () => {
    const s = await mount();
    fireEvent.click(screen.getByRole('button', { name: 'Freeze' }));
    expect(s.freeze).toHaveBeenCalled();
    await act(async () => s.tell(status({ canFreeze: false })));
    const b = screen.getByRole('button', { name: 'Freeze' }) as HTMLButtonElement;
    expect(b.disabled).toBe(true);
  });

  it('shows the long second in place of the buttons, and lets go of Fire', async () => {
    const s = await mount();
    s.pad = { x: 0, y: 0, fire: true };
    await act(async () => s.tell(status({ second })));
    expect(s.pad.fire).toBe(false);
    expect(screen.queryByRole('button', { name: 'Fire' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Heart, 60 percent' }));
    expect(s.choose).toHaveBeenCalledWith('heart');
    expect(audio.still).toHaveBeenLastCalledWith(true);
  });

  it('plays with keys too', async () => {
    const s = await mount();
    fireEvent.keyDown(window, { key: 'w' });
    expect(s.pad.y).toBe(1);
    fireEvent.keyUp(window, { key: 'w' });
    fireEvent.keyDown(window, { key: ' ' });
    expect(s.pad.fire).toBe(true);
    fireEvent.keyDown(window, { key: 'q' });
    expect(s.freeze).toHaveBeenCalled();
    await act(async () => s.tell(status({ second })));
    fireEvent.keyDown(window, { key: '1' });
    fireEvent.keyDown(window, { key: 'Enter' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(s.choose).toHaveBeenCalledWith('head');
    expect(s.go).toHaveBeenCalled();
    expect(s.back).toHaveBeenCalled();
  });

  it('does not walk on by itself after a key was let go in the long second', async () => {
    const s = await mount();
    fireEvent.keyDown(window, { key: 'w' });
    expect(s.pad.y).toBe(1);
    await act(async () => s.tell(status({ second })));
    fireEvent.keyUp(window, { key: 'w' });
    await act(async () => s.tell(status()));
    fireEvent.keyDown(window, { key: 'd' });
    expect(s.pad.y).toBe(0);
  });

  it('starts its sounds on the first touch and plays what happens', async () => {
    const s = await mount();
    expect(audio.start).not.toHaveBeenCalled();
    fireEvent.pointerDown(window);
    expect(audio.start).toHaveBeenCalled();
    expect(music.start).toHaveBeenCalled();
    await act(async () => s.onEvents([{ type: 'cover' }]));
    expect(audio.play).toHaveBeenCalledWith(expect.objectContaining({ kind: 'cover' }));
  });

  it('names the stretch as it wakes', async () => {
    const s = await mount();
    await act(async () => s.onEvents([{ type: 'stage', name: 'The long bend' }]));
    expect(screen.getByTestId('stage').textContent).toBe('The long bend');
  });

  it('takes the weapons away once the tower is yours, and lets you walk on', async () => {
    const s = await mount();
    await act(async () => s.tell(status({ tower: 'yours', hidden: false, behind: false })));
    expect(screen.queryByRole('button', { name: 'Fire' })).toBeNull();
    expect(screen.getByTestId('aim')).toBeTruthy();
    expect(screen.getByText('Go round the tower to its stair')).toBeTruthy();
    expect(music.follow).toHaveBeenLastCalledWith(expect.objectContaining({ won: true }));
  });

  it('leaves you with the view, and then goes on with the story', async () => {
    const done = vi.fn();
    const s = await mount(done);
    await act(async () => s.tell(status({ tower: 'top', over: 'won' })));
    expect(screen.getByText('All of Mars')).toBeTruthy();
    expect(music.follow).toHaveBeenLastCalledWith(expect.objectContaining({ out: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Go on' }));
    expect(done).toHaveBeenCalled();
  });

  it('lets a story hear what the dish caught before it goes on', async () => {
    const done = vi.fn();
    const heard = [{ at: 0, text: 'The saxophone again.' }];
    const s = await mount(done, { heard });
    await act(async () => s.tell(status({ tower: 'top', over: 'won' })));
    fireEvent.click(screen.getByRole('button', { name: 'Go on' }));
    expect(music.listen).toHaveBeenCalledOnce();
    expect(done).not.toHaveBeenCalled();
    expect(screen.queryByText('All of Mars')).toBeNull();
    expect(screen.getByTestId('line').textContent).toBe('The saxophone again.');
    fireEvent.click(screen.getByRole('button', { name: 'Go on' }));
    expect(done).toHaveBeenCalledOnce();
  });

  it('begins where a story says, as whom it says, and tells it of every stretch won', async () => {
    const [onStage, onLeave] = [vi.fn(), vi.fn()];
    const scene = await mount(undefined, { who: 'yellow', stage: 1, onStage, onLeave });
    expect(scene.opts).toMatchObject({ stage: 1, who: 'yellow' });
    act(() => scene.onEvents([{ type: 'clear' }]));
    expect(onStage).toHaveBeenCalledWith(2);
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(onLeave).toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: 'Leave' })).toBeNull();
  });

  it('says so without WebGL', async () => {
    FakeScene.fail = true;
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<CoverFight />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/WebGL/);
    error.mockRestore();
  });

  it('puts everything away when you leave', async () => {
    const s = await mount();
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
    expect(audio.dispose).toHaveBeenCalled();
    expect(music.dispose).toHaveBeenCalled();
  });
});

describe('its few words', () => {
  it('calls the Crouch button by what it does now', () => {
    const now = { low: false, cover: false, slides: false };
    expect(crouchWord(now)).toBe('Crouch');
    expect(crouchWord({ ...now, slides: true })).toBe('Slide');
    expect(crouchWord({ ...now, cover: true })).toBe('Hide');
    expect(crouchWord({ ...now, low: true })).toBe('Stand');
  });

  it('says what to do next', () => {
    expect(hintOf(status(), false)).toBe('');
    expect(hintOf(status({ chest: 'hums' }), true)).toMatch(/iron chest/);
    expect(hintOf(status({ chest: 'opens' }), true)).toBe('');
    expect(hintOf(status(), true)).toMatch(/freeze time/);
    expect(hintOf(status({ charge: 0 }), true)).toMatch(/^Fire to come out/);
    expect(hintOf(status({ hidden: false }), true)).toBe('');
    expect(hintOf(status({ hidden: false, behind: false }), true)).toBe('');
    expect(hintOf(status({ hidden: false, cover: true }), true)).toMatch(/^Hide/);
    expect(hintOf(status({ over: 'lost' }), true)).toBe('');
    expect(hintOf(status({ tower: 'top' }), false)).toBe('Walk out to the end');
  });

  it('draws again only when something looks different', () => {
    expect(sameLook(status({ life: 0.5 }), status({ life: 0.5001 }))).toBe(true);
    expect(sameLook(status({ life: 0.5 }), status({ life: 0.6 }))).toBe(false);
  });
});
