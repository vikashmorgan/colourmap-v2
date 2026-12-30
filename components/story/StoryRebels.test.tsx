import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const made = vi.hoisted(() => ({ all: [] as unknown[], broken: false }));
interface Fake {
  opts: Record<string, unknown>;
  shown: Record<string, unknown>;
  holds: boolean;
  talk: { beat: { id: string } | null } | null;
  onStatus: (s: unknown) => void;
  onTale: (e: unknown) => void;
  [fn: string]: unknown;
}
const fake = vi.hoisted(() => (names: string[]) => {
  return class {
    holds = false;
    touch = true;
    talk = null;
    ready = Promise.resolve();
    shown: object = { talk: null, film: true };
    onStatus = () => {};
    onTale = () => {};
    speaks = () => null;
    now = () => this.shown;
    constructor(
      _c: HTMLCanvasElement,
      readonly opts: object = {},
    ) {
      if (made.broken) throw new Error('no WebGL');
      for (const n of ['next', 'answer', 'skip', 'resize', 'dispose', ...names])
        Object.assign(this, { [n]: vi.fn() });
      made.all.push(this);
    }
  };
});
vi.mock('./rebels/bar-scene', () => ({ RebelBarScene: fake(['retry']) }));
vi.mock('./rebels/shop-scene', () => ({ ShopScene: fake([]) }));
vi.mock('./rebels/fight-scene', () => ({
  FightScene: fake(['retry', 'punch', 'duck', 'big']),
}));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
const juke = vi.hoisted(() => ({ nr: 0, kicks: 0, near: 0 }));
vi.mock('@/components/biker-bar/music', () => ({
  JukeMusic: class {
    get nr() {
      return juke.nr;
    }
    set nr(n) {
      juke.nr = n;
    }
    start() {}
    hear(near: number) {
      juke.near = near;
    }
    kick() {
      juke.kicks++;
      juke.nr = (juke.nr + 1) % 3;
      return juke.nr;
    }
    dispose() {}
  },
}));
const blows = vi.hoisted(() => ({ play: vi.fn() }));
vi.mock('@/components/blade/sound', () => ({
  BladeAudio: class {
    start() {}
    play = blows.play;
    dispose() {}
  },
}));

import StoryRebels, { type RebelPlace } from './StoryRebels';

const calls = { onStep: vi.fn(), onTune: vi.fn(), onEnd: vi.fn(), onLeave: vi.fn() };
async function mount(place: RebelPlace) {
  render(<StoryRebels place={place} {...calls} />);
  await waitFor(() => expect(made.all).toHaveLength(1));
  await screen.findByRole('button', { name: 'Skip' });
  return made.all[0] as Fake;
}
const show = (s: Fake, o: object) =>
  act(() => {
    s.shown = { talk: null, film: false, game: null, fight: null, again: false, ...o };
    s.onStatus(s.shown);
  });
const tale = (s: Fake, e: object) => act(() => s.onTale(e));
const button = (name: string | RegExp) => screen.queryByRole('button', { name });

beforeEach(() => {
  made.all = [];
  made.broken = false;
  Object.assign(juke, { nr: 0, kicks: 0 });
  blows.play.mockClear();
  for (const c of Object.values(calls)) c.mockClear();
});
afterEach(cleanup);

const GAME = { at: 0, breath: 0.5, spent: false, tired: false, hint: 'He is tired. Push!' };
const FIGHT = { you: 80, him: 60, big: false, shows: false, hint: '' };

describe('the bikers’ bar, on the page', () => {
  it('begins where you are, and Skip and Enter go past a film', async () => {
    const s = await mount({ at: 'bar', step: 'drinks' });
    expect(s.opts).toEqual({ step: 'drinks' });
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.skip).toHaveBeenCalledTimes(2);
  });

  it('pushes for as long as you hold the button, or the space bar', async () => {
    const s = await mount({ at: 'bar', step: 'rebels' });
    show(s, { game: GAME });
    expect(screen.getByTestId('hint').textContent).toBe(GAME.hint);
    expect(screen.getByRole('meter', { name: 'Breath' }).getAttribute('value')).toBe('0.5');
    fireEvent.pointerDown(screen.getByTestId('push'), { pointerId: 4 });
    expect(s.holds).toBe(true);
    fireEvent.pointerUp(window, { pointerId: 4 });
    expect(s.holds).toBe(false);
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    expect(s.holds).toBe(true);
    fireEvent.keyUp(window, { key: ' ', code: 'Space' });
    expect(s.holds).toBe(false);
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    fireEvent.blur(window);
    expect(s.holds).toBe(false);
    show(s, { game: { ...GAME, spent: true } });
    expect(button('Breathe')).toBeTruthy();
  });

  it('lets you put your arm up again', async () => {
    const s = await mount({ at: 'bar', step: 'rebels' });
    show(s, { game: GAME, again: true });
    expect(screen.queryByTestId('push')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Arm up again' }));
    expect(s.retry).toHaveBeenCalled();
  });

  it('tells the story on, and somebody kicks the jukebox for the arm wrestling', async () => {
    const s = await mount({ at: 'bar', step: 'rebels' });
    expect(juke.nr).toBe(2);
    tale(s, { type: 'part', part: 'wrestle' });
    expect(juke).toMatchObject({ nr: 0, kicks: 1, near: 1 });
    tale(s, { type: 'game', event: 'won' });
    expect(blows.play).toHaveBeenCalledWith(expect.objectContaining({ kind: 'slam' }));
    tale(s, { type: 'step', step: 'drinks' });
    expect(calls.onStep).toHaveBeenCalledWith('drinks');
    tale(s, { type: 'over' });
    expect(calls.onEnd).toHaveBeenCalledTimes(1);
  });

  it('has them speak on their plates, and answers with what you pick', async () => {
    const s = await mount({ at: 'bar', step: 'rebels' });
    show(s, {
      talk: {
        id: 'arms',
        who: 'anvil',
        says: 'I believe arms.',
        choices: [{ id: 'a', text: 'Mine are new.', cut: true }],
      },
    });
    expect(screen.getByTestId('line').textContent).toContain('I believe arms.');
    const pick = await screen.findByRole('button', { name: /Mine are new/ }, { timeout: 4000 });
    fireEvent.click(pick);
    await waitFor(() => expect(s.answer).toHaveBeenCalledWith('a'));
  });
});

describe('the shop, on the page', () => {
  it('keeps what he built, and goes on', async () => {
    const s = await mount({ at: 'shop' });
    expect(juke.nr).toBe(1);
    tale(s, { type: 'tune', tune: 'fast' });
    tale(s, { type: 'over' });
    expect(calls.onTune).toHaveBeenCalledWith('fast');
    expect(calls.onEnd).toHaveBeenCalledTimes(1);
  });
});

describe('the pit, on the page', () => {
  it('has two buttons, and a third only when it helps', async () => {
    const s = await mount({ at: 'pit', won: true });
    expect(s.opts).toEqual({ won: true });
    show(s, { fight: FIGHT });
    expect(screen.getByRole('meter', { name: 'Hammer' }).getAttribute('value')).toBe('0.6');
    fireEvent.click(screen.getByTestId('punch'));
    fireEvent.click(screen.getByTestId('duck'));
    expect(screen.queryByTestId('big')).toBeNull();
    show(s, { fight: { ...FIGHT, big: true, shows: true } });
    fireEvent.click(screen.getByTestId('big'));
    expect(
      [s.punch, s.duck, s.big].map((f) => vi.mocked(f as () => void).mock.calls.length),
    ).toEqual([1, 1, 1]);
  });

  it('has a key for each', async () => {
    const s = await mount({ at: 'pit', won: false });
    show(s, { fight: FIGHT });
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    fireEvent.keyDown(window, { key: ' ', code: 'Space', repeat: true });
    fireEvent.keyDown(window, { key: 's', code: 'KeyS' });
    fireEvent.keyDown(window, { key: 'ArrowDown', code: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'e', code: 'KeyE' });
    expect(
      [s.punch, s.duck, s.big].map((f) => vi.mocked(f as () => void).mock.calls.length),
    ).toEqual([1, 2, 1]);
  });

  it('losing is not the end: you get up', async () => {
    const s = await mount({ at: 'pit', won: false });
    tale(s, { type: 'over', won: false });
    expect(calls.onEnd).not.toHaveBeenCalled();
    show(s, { fight: FIGHT, again: true });
    fireEvent.click(screen.getByRole('button', { name: 'Get up' }));
    expect(s.retry).toHaveBeenCalled();
    tale(s, { type: 'leave' });
    expect(calls.onEnd).toHaveBeenCalledTimes(1);
  });

  it('can be left, and puts everything away', async () => {
    const s = await mount({ at: 'pit', won: false });
    show(s, { fight: FIGHT });
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(calls.onLeave).toHaveBeenCalled();
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
  });

  it('says so when there is no WebGL', async () => {
    made.broken = true;
    render(<StoryRebels place={{ at: 'pit', won: false }} {...calls} />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
