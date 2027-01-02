import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lengthFor, ROLL_ON } from '@/lib/art/race-finale';
import { TRACKS } from '@/lib/art/race-track';
import { BUILD_KEY, DEFAULT_BUILD } from '@/lib/art/robot-build';
import { newRally, type Rally, yourRacer } from '@/lib/art/space-rally';
import { type FinaleCue, FinaleShow } from './finale-show';
import { PARTY_CAST } from './party-cast';
import { loadParty, type PartyShape, shapeOf } from './party-shape';

vi.mock('./party-shape', async (real) => ({
  ...(await real<typeof import('./party-shape')>()),
  loadParty: vi.fn(),
}));

const track = TRACKS.canyon;
let one: PartyShape;
beforeEach(() => {
  one ??= shapeOf(PARTY_CAST.hound(), 'far');
  vi.mocked(loadParty).mockReset().mockResolvedValue(one);
});
afterEach(() => vi.restoreAllMocks());

/** A race you have just won, or lost to `before` others. */
const over = (rally: Rally, before = 0) => {
  rally.phase = 'done';
  rally.time = 100;
  yourRacer(rally).done = 100;
  for (const r of rally.racers.filter((c) => c.id !== 'you').slice(0, before)) r.done = 90;
  return rally;
};
const racing = async (show: FinaleShow) => {
  const rally = newRally(track);
  rally.phase = 'race';
  rally.time = 1;
  show.step(rally, 0.1);
  expect(loadParty).not.toHaveBeenCalled();
  rally.time = 6;
  show.step(rally, 0.1);
  await vi.waitFor(() => expect(loadParty).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r, 0));
  return { rally };
};
const play = (show: FinaleShow, rally: Rally, secs: number) => {
  const heard: FinaleCue[] = [];
  for (let t = 0; t < secs; t += 0.05) {
    const cue = show.step(rally, 0.05);
    if (cue) heard.push(cue);
  }
  return heard;
};

describe('the end of a race in the game', () => {
  it('fetches everybody while you race, lets you roll on, then plays it and shows the result', async () => {
    const ready = vi.fn();
    const show = new FinaleShow(track, '', true, ready);
    const { rally } = await racing(show);
    await vi.waitFor(() => expect(ready).toHaveBeenCalledOnce());
    over(rally);
    show.step(rally, 0.1);
    expect([show.waiting, show.on, show.film]).toEqual([true, false, false]);
    expect(show.look()).toBeNull();
    expect(play(show, rally, ROLL_ON)).toEqual(['begin']);
    expect([show.waiting, show.on, show.film]).toEqual([true, true, true]);
    expect(show.look()?.shot.id).toBe('run');
    expect(play(show, rally, lengthFor(1))).toEqual(['five', 'applause']);
    // The result is up, and they dance on behind it.
    expect([show.waiting, show.on]).toEqual([false, true]);
    play(show, rally, 10);
    expect(show.look()?.shot.id).toBe('cup');
    show.reset();
    expect([show.waiting, show.on]).toEqual([false, false]);
    show.dispose();
    expect(show.group.parent).toBeNull();
  });

  it('goes straight to the cup when you did not win, and to the result when you have seen enough', async () => {
    const show = new FinaleShow(track, 'hound', true);
    const { rally } = await racing(show);
    show.end();
    expect(show.on).toBe(false);
    over(rally, 2);
    play(show, rally, ROLL_ON + 0.2);
    expect(show.look()?.shot.id).toBe('podium');
    show.end();
    expect(show.waiting).toBe(false);
    expect(show.look()?.shot.id).toBe('cup');
  });

  it('gives you only the result when they have not come', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(loadParty).mockRejectedValue(new Error('offline'));
    const show = new FinaleShow(track, 'ram', true);
    const { rally } = await racing(show);
    await vi.waitFor(() => expect(warn).toHaveBeenCalled());
    expect(play(show, over(rally), ROLL_ON + 1)).toEqual([]);
    expect([show.waiting, show.on]).toEqual([false, false]);
    expect(show.look()).toBeNull();
  });
});

it('is another party once your robot wears another paint', () => {
  const show = new FinaleShow(track, 'you', true);
  expect(show.is(track, 'you')).toBe(true);
  expect(show.is(track, 'nine')).toBe(false);
  expect(show.is(TRACKS.rally, 'you')).toBe(false);
  window.localStorage.setItem(BUILD_KEY, JSON.stringify({ ...DEFAULT_BUILD, main: '#c23a22' }));
  expect(show.is(track, 'you')).toBe(false);
  window.localStorage.removeItem(BUILD_KEY);
  show.dispose();
});
