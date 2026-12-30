import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LampEvent, LampStep } from '@/lib/art/red-lamp';
import { partsOf } from '@/lib/art/talk';
import { FATE_ASKS, FATES, type Fate } from '@/lib/art/toll-talk';
import type { LampStatus } from './lamp-scene';
import { type Score, WIND } from './score';

const base: LampStatus = {
  step: 'yard',
  film: null,
  line: null,
  talk: null,
  prompt: null,
  held: false,
  asks: false,
  goal: { name: 'The station', far: 80, side: 0.2 },
  life: 60,
  gun: 'ray',
  lost: false,
  foe: null,
};
class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  tale: { step: LampStep; film: { id: string } | null; asks: boolean };
  pad = { x: 0, y: 0, fire: false };
  ready = Promise.resolve();
  shown = base;
  onStory: (s: LampStatus) => void = () => {};
  onTale: (e: LampEvent) => void = () => {};
  onEvents: (e: unknown[], ear: unknown) => void = () => {};
  swapGun = vi.fn();
  roll = vi.fn();
  skip = vi.fn();
  next = vi.fn();
  answer = vi.fn();
  press = vi.fn();
  decide = vi.fn();
  retry = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  speaks = () => ({ x: 100, y: 100, r: 20 });
  now = () => this.shown;
  constructor(
    _c: HTMLCanvasElement,
    readonly opts: { step: LampStep; fate: Fate | null; who: string },
  ) {
    if (FakeScene.broken) throw new Error('no WebGL');
    this.tale = {
      step: opts.step,
      film: opts.step === 'signs' ? { id: 'far' } : null,
      asks: false,
    };
    FakeScene.made.push(this);
  }
}
vi.mock('./lamp-scene', () => ({ LampScene: FakeScene }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/ride/world', () => ({ rideWorld: () => ({}) }));

import StoryLamp, { follow } from './StoryLamp';

const fakeScore = () => ({
  playing: null as string | null,
  start: vi.fn(),
  play: vi.fn(),
  danger: vi.fn(),
  roar: vi.fn(),
  hit: vi.fn(),
});
let score: ReturnType<typeof fakeScore>;
const calls = { onStep: vi.fn(), onFate: vi.fn(), onEnd: vi.fn(), onLeave: vi.fn() };

async function mount(step: LampStep = 'yard', fate: Fate | null = null) {
  render(<StoryLamp step={step} fate={fate} score={score as unknown as Score} {...calls} />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  await screen.findByRole('button', { name: /Change weapon/ });
  return FakeScene.made[0];
}
const show = (s: FakeScene, o: Partial<LampStatus>) =>
  act(() => {
    s.shown = { ...base, ...o };
    s.tale.asks = s.shown.asks;
    s.onStory(s.shown);
  });
const button = (name: string | RegExp) => screen.queryByRole('button', { name });

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  score = fakeScore();
  for (const c of Object.values(calls)) c.mockClear();
});
afterEach(cleanup);

describe('the Red Lamp Station, on the page', () => {
  it('begins where you are, with what you did before', async () => {
    const s = await mount('lamps', 'saved');
    expect(s.opts).toMatchObject({ step: 'lamps', fate: 'saved', who: 'yellow' });
    expect(screen.getByTestId('goal').textContent).toBe('The station80 m');
    fireEvent.pointerDown(screen.getByTestId('fire'), { pointerId: 3 });
    expect(s.pad.fire).toBe(true);
    fireEvent.keyDown(window, { key: 'r' });
    fireEvent.keyDown(window, { key: 'g' });
    expect(s.roll).toHaveBeenCalledTimes(1);
    expect(s.swapGun).toHaveBeenCalledTimes(1);
  });

  it('shows what is left of a strong one', async () => {
    const s = await mount();
    show(s, { foe: { name: 'Treads', life: 0.4 } });
    expect(screen.getByRole('meter', { name: 'Treads' }).getAttribute('value')).toBe('0.4');
  });

  it('has nothing over a film but Skip, and Enter for it', async () => {
    const s = await mount();
    show(s, { film: 'look' });
    expect(screen.queryByTestId('fire')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.skip).toHaveBeenCalledTimes(2);
    // What you did yourself, you see to its end.
    show(s, { film: 'kick' });
    expect(button('Skip')).toBeNull();
  });

  it('lets them speak on their plates, and answers with what you pick', async () => {
    const s = await mount();
    show(s, { talk: { id: 'kind', who: 'postman', says: 'You’re kind.' } });
    expect(screen.getByTestId('line').textContent).toContain('You’re kind.');
    expect(screen.queryByTestId('fire')).toBeNull();
    show(s, {
      talk: {
        id: 'x',
        who: 'treads',
        says: 'So?',
        choices: [
          { id: 'a', text: 'Past you.', cut: true },
          { id: 'b', text: 'Nowhere.' },
        ],
      },
    });
    const pick = await screen.findByRole('button', { name: /Past you/ }, { timeout: 4000 });
    fireEvent.click(pick);
    await waitFor(() => expect(s.answer).toHaveBeenCalledWith('a'));
  });

  it('has one button while it all goes slow, and one key', async () => {
    const s = await mount();
    show(s, { held: true });
    expect(screen.queryByTestId('fire')).toBeNull();
    expect(screen.queryByTestId('prompt')).toBeNull();
    show(s, { held: true, prompt: 'pulse' });
    fireEvent.click(screen.getByRole('button', { name: 'Pulse' }));
    fireEvent.keyDown(window, { key: ' ' });
    expect(s.press).toHaveBeenCalledTimes(2);
    show(s, { held: true, prompt: 'kick' });
    expect(button('Kick')).not.toBeNull();
  });

  it('asks what you do with the postman, and tells the story', async () => {
    const s = await mount();
    show(s, { asks: true });
    expect(screen.getByTestId('line').textContent).toContain(FATE_ASKS.split(' ')[0]);
    // A plate at a time, and your answers only with the last: the first tap says it all, the next goes on.
    expect(partsOf(FATE_ASKS).length).toBeGreaterThan(1);
    expect(button(/Save him/)).toBeNull();
    for (let i = 1; i < partsOf(FATE_ASKS).length; i++) {
      const before = screen.getByTestId('line').textContent;
      fireEvent.keyDown(window, { key: 'Enter' });
      fireEvent.keyDown(window, { key: 'Enter' });
      expect(screen.getByTestId('line').textContent).not.toBe(before);
    }
    const saves = await screen.findByRole('button', { name: /Save him/ }, { timeout: 12_000 });
    fireEvent.click(saves);
    await waitFor(() => expect(s.decide).toHaveBeenCalledWith('saved'), { timeout: 4000 });
    expect(FATES).toHaveLength(3);
    act(() => s.onTale({ type: 'fate', fate: 'saved' }));
    act(() => s.onTale({ type: 'step', step: 'yard' }));
    act(() => s.onTale({ type: 'done' }));
    expect(calls.onFate).toHaveBeenCalledWith('saved');
    expect(calls.onStep).toHaveBeenCalledWith('yard');
    expect(calls.onEnd).toHaveBeenCalledTimes(1);
  }, 20_000);

  it('gets you up again where you fell, and lets you leave', async () => {
    const s = await mount();
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(calls.onLeave).toHaveBeenCalled();
    show(s, { lost: true });
    fireEvent.click(screen.getByRole('button', { name: 'Get up' }));
    expect(s.retry).toHaveBeenCalled();
  });

  it('says so where there is no WebGL', async () => {
    FakeScene.broken = true;
    render(<StoryLamp step="signs" score={score as unknown as Score} {...calls} />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });

  it('has the music go with it: wide, quiet, and in danger', () => {
    const go = (e: LampEvent) => follow(score as unknown as Score, e);
    go({ type: 'film', film: 'far' });
    expect(score.play).toHaveBeenLastCalledWith('wide');
    go({ type: 'over', film: 'far' });
    expect(score.play).toHaveBeenLastCalledWith('walk');
    go({ type: 'film', film: 'look' });
    expect(score.roar).toHaveBeenLastCalledWith(WIND);
    go({ type: 'talk' });
    expect(score.roar).toHaveBeenLastCalledWith(0);
    go({ type: 'rush', foes: ['scorpion'] });
    expect(score.danger).toHaveBeenLastCalledWith(true);
    go({ type: 'step', step: 'toll' });
    expect(score.danger).toHaveBeenLastCalledWith(false);
    go({ type: 'film', film: 'ride' });
    expect(score.play).toHaveBeenLastCalledWith('lights');
    go({ type: 'lost' });
    expect(score.danger).toHaveBeenLastCalledWith(false);
  });
});
