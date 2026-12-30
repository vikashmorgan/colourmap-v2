import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Hands, IDLE } from '@/components/combat/Aim';
import type { DesertEvent, Step } from '@/lib/art/story';
import { type Score, WIND } from './score';
import type { StoryStatus } from './story-scene';

const base: StoryStatus = {
  step: 'sand',
  film: null,
  line: null,
  choices: [],
  goal: { name: 'Their fire', why: 'Hear the chief', far: 120, side: 0.4 },
  life: 60,
  gun: 'ray',
  task: null,
  lost: false,
};
class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  tale: { step: Step; film: { id: string } | null };
  pad = { x: 0, y: 0, fire: false };
  ready = Promise.resolve();
  onStory: (s: StoryStatus) => void = () => {};
  onTale: (e: DesertEvent) => void = () => {};
  onEvents: (e: unknown[], ear: unknown) => void = () => {};
  onRoar: (k: number) => void = () => {};
  onHit = () => {};
  onAnswer: (a: string) => void = () => {};
  onHands: (h: Hands) => void = () => {};
  turn = vi.fn();
  punch = vi.fn();
  roll = vi.fn();
  skip = vi.fn();
  say = vi.fn();
  goOn = vi.fn();
  face = () => null;
  retry = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  now = () => base;
  who: string;
  ship: string;
  constructor(_c: HTMLCanvasElement, opts: { step: Step; who: string; ship: { colour: string } }) {
    this.who = opts.who;
    this.ship = opts.ship.colour;
    if (FakeScene.broken) throw new Error('no WebGL');
    this.tale = { step: opts.step, film: opts.step === 'crash' ? { id: 'crash' } : null };
    FakeScene.made.push(this);
  }
}
vi.mock('./story-scene', () => ({ StoryScene: FakeScene }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
const rideWorld = vi.fn((_o?: { hours?: boolean }) => ({}));
vi.mock('@/components/ride/world', () => ({
  rideWorld: (o?: { hours?: boolean }) => rideWorld(o),
}));

import { Narrator, NarratorHere } from './narrator';
import StoryDesert, { follow } from './StoryDesert';

const fakeScore = () => ({
  playing: null as string | null,
  start: vi.fn(),
  play: vi.fn(),
  danger: vi.fn(),
  roar: vi.fn(),
  radio: vi.fn(),
  hit: vi.fn(),
});
let score: ReturnType<typeof fakeScore>;
const calls = { onStep: vi.fn(), onAnswer: vi.fn(), onEnd: vi.fn(), onLeave: vi.fn() };

async function mount(step: Step = 'sand') {
  render(<StoryDesert step={step} score={score as unknown as Score} {...calls} />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  await screen.findByRole('button', { name: 'Roll' });
  return FakeScene.made[0];
}
const show = (s: FakeScene, o: Partial<StoryStatus>) => act(() => s.onStory({ ...base, ...o }));

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  score = fakeScore();
  for (const c of Object.values(calls)) c.mockClear();
});
afterEach(cleanup);

describe('the desert', () => {
  it('shows your life and where to go, and walks and fires', async () => {
    const s = await mount();
    expect(screen.getByTestId('goal').textContent).toBe('Their fire120 mHear the chief');
    expect(screen.getByRole('meter').getAttribute('value')).toBe('0.6');
    fireEvent.pointerDown(screen.getByTestId('fire'), { pointerId: 3 });
    expect(s.pad.fire).toBe(true);
    const zone = screen.getByTestId('stick-zone');
    fireEvent.pointerDown(zone, { pointerId: 1, clientX: 90, clientY: 300 });
    fireEvent.pointerMove(zone, { pointerId: 1, clientX: 90, clientY: 200 });
    expect(s.pad.y).toBeGreaterThan(0.9);
    // One gun is all he has out here.
    expect(screen.queryByRole('button', { name: /weapon/ })).toBeNull();
  });

  it('aims with the right thumb, on the Fire button too, and shows the cross', async () => {
    const s = await mount();
    expect(screen.queryByTestId('cross')).toBeNull();
    act(() => s.onHands({ ...IDLE, aims: true, on: false, close: false }));
    expect(screen.getByTestId('cross')).toBeTruthy();
    for (const id of ['aim', 'fire']) {
      s.turn.mockClear();
      fireEvent.pointerDown(screen.getByTestId(id), { pointerId: 5, clientX: 0, clientY: 0 });
      fireEvent.pointerMove(screen.getByTestId(id), { pointerId: 5, clientX: 20, clientY: -20 });
      expect(s.turn.mock.calls[0][0]).toBeLessThan(0);
      expect(s.turn.mock.calls[0][1]).toBeGreaterThan(0);
    }
  });

  it('names the Roll button Slide while you run, and shows the big ray when it is ready', async () => {
    const s = await mount();
    act(() => s.onHands({ ...IDLE, aims: true }));
    expect(screen.getByRole('button', { name: 'Roll' })).toBeTruthy();
    expect(screen.queryByTestId('full')).toBeNull();
    act(() => s.onHands({ ...IDLE, aims: true, full: true, slides: true }));
    expect(screen.getByRole('button', { name: 'Slide' })).toBeTruthy();
    expect(screen.getByTestId('full')).toBeTruthy();
  });

  it('shows Punch only up close, and has a key for it', async () => {
    const s = await mount();
    expect(screen.queryByTestId('punch')).toBeNull();
    act(() => s.onHands({ ...IDLE, aims: true, on: true, close: true }));
    fireEvent.click(screen.getByTestId('punch'));
    fireEvent.keyDown(window, { key: 'e' });
    expect(s.punch).toHaveBeenCalledTimes(2);
  });

  it('keeps its own evening, whatever the hour is on Mars', async () => {
    await mount();
    expect(rideWorld).toHaveBeenLastCalledWith({ hours: false });
  });

  it('says to walk any way you like while there is nowhere you have to go', async () => {
    const s = await mount();
    show(s, { goal: null, task: { text: 'Walk, any way you like' } });
    expect(screen.getByText('Walk, any way you like')).toBeTruthy();
    expect(screen.queryByTestId('goal')).toBeNull();
  });

  it('rolls, by button and by key', async () => {
    const s = await mount();
    fireEvent.click(screen.getByRole('button', { name: 'Roll' }));
    fireEvent.keyDown(window, { key: 'r' });
    expect(s.roll).toHaveBeenCalledTimes(2);
  });

  it('takes keys, and lets go of them when the window goes', async () => {
    const s = await mount();
    fireEvent.keyDown(window, { key: 'w' });
    fireEvent.keyDown(window, { key: ' ' });
    expect(s.pad).toMatchObject({ y: 1, fire: true });
    fireEvent.keyUp(window, { key: ' ' });
    expect(s.pad.fire).toBe(false);
    fireEvent.blur(window);
    expect(s.pad.y).toBe(0);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.skip).toHaveBeenCalled();
    expect(score.start).toHaveBeenCalled();
    fireEvent(window, new Event('resize'));
    expect(s.resize).toHaveBeenCalled();
  });

  it('takes the player’s own keys, lists them, and lets you leave', async () => {
    localStorage.setItem('games.keys', '{"story":{"fire":"KeyP"}}');
    const s = await mount();
    expect((await screen.findByTestId('keys')).textContent).toBe(
      'WASD or arrows walk · P fire · R roll · E punch',
    );
    fireEvent.keyDown(window, { code: 'KeyP', key: 'p' });
    expect(s.pad.fire).toBe(true);
    fireEvent.keyUp(window, { code: 'KeyP', key: 'p' });
    expect(s.pad.fire).toBe(false);
    localStorage.removeItem('games.keys');
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Leave' }));
    expect(calls.onLeave).toHaveBeenCalledOnce();
  });

  it('ends what is said over a film when you skip it, and lowers the noise while he speaks', async () => {
    const told = new Narrator();
    const [hush, room] = [vi.spyOn(told, 'hush'), vi.spyOn(told, 'whileSpeaking')];
    render(
      <NarratorHere.Provider value={told}>
        <StoryDesert step="walk" score={score as unknown as Score} {...calls} />
      </NarratorHere.Provider>,
    );
    await screen.findByTestId('fire');
    const s = FakeScene.made[0];
    expect(room).toHaveBeenCalled();
    // Enter outside a film ends nothing.
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(hush).not.toHaveBeenCalled();
    Object.assign(s.tale, { film: { id: 'wake', t: 1 } });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(hush).toHaveBeenCalled();
    expect(s.skip).toHaveBeenCalledTimes(2);
  });

  it('puts the buttons away in a film, which can be skipped', async () => {
    const s = await mount();
    show(s, { film: 'wake', line: { text: 'Then it was quiet.' } });
    expect(screen.queryByTestId('fire')).toBeNull();
    expect(screen.getByTestId('line').textContent).toBe('Then it was quiet.');
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(s.skip).toHaveBeenCalled();
  });

  it('lets you read what the chief asks while you choose, and answer him', async () => {
    const s = await mount('chief');
    show(s, {
      film: 'talk',
      line: { text: 'So who are you?', who: 'The chief' },
      choices: [
        { id: 'man', text: 'A man.' },
        { id: 'unknown', text: 'I don’t know.' },
      ],
    });
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();
    // On the plates, not in the line of a film as well.
    expect(screen.getAllByTestId('line')).toHaveLength(1);
    const yes = await screen.findByRole('button', { name: 'I don’t know.' }, { timeout: 5000 });
    expect(document.body.textContent).toContain('So who are you?');
    fireEvent.click(yes);
    await waitFor(() => expect(s.say).toHaveBeenCalledWith('unknown'));
    s.onAnswer('unknown');
    expect(calls.onAnswer).toHaveBeenCalledWith('unknown');
  });

  it('says whom to take down, and how many are left', async () => {
    const s = await mount('ambush');
    show(s, { goal: null, task: { text: 'Take down the lizard men', left: 5 } });
    expect(screen.getByTestId('task').textContent).toBe('Take down the lizard men5 left');
  });

  it('plays as the yellow robot, whoever is chosen elsewhere', async () => {
    window.sessionStorage.setItem('drive.space.character', 'lantern');
    const s = await mount();
    expect(s.who).toBe('yellow');
  });

  it('comes down in the ship of sand, chrome and copper', async () => {
    expect((await mount()).ship).toBe('trio');
  });

  it('starts the step again when you go down', async () => {
    const s = await mount();
    show(s, { lost: true });
    fireEvent.click(screen.getByRole('button', { name: 'Get up' }));
    expect(s.retry).toHaveBeenCalled();
  });

  it('hands on each step, and the end', async () => {
    const s = await mount();
    act(() => s.onTale({ type: 'step', step: 'ambush' }));
    expect(calls.onStep).toHaveBeenLastCalledWith('ambush');
    expect(calls.onEnd).not.toHaveBeenCalled();
    act(() => s.onTale({ type: 'step', step: 'outpost' }));
    expect(calls.onStep).toHaveBeenLastCalledWith('outpost');
    expect(calls.onEnd).toHaveBeenCalled();
    s.onRoar(0.5);
    s.onHit();
    expect(score.roar).toHaveBeenCalledWith(0.5);
    expect(score.hit).toHaveBeenCalled();
    s.onEvents([{ type: 'shot', pos: [0, 0, 0], gun: 'ray' }], { pos: [0, 0, 0], yaw: 0 });
  });

  it('says so when it cannot be drawn, and leaves nothing running', async () => {
    const s = await mount();
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
    FakeScene.broken = true;
    render(<StoryDesert step="crash" score={score as unknown as Score} {...calls} />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});

describe('the music', () => {
  const on = (...events: DesertEvent[]) => {
    for (const e of events) follow(score as unknown as Score, e);
    return score;
  };
  it('leaves you in the wind with the broken radio, and begins when it is over', () => {
    on({ type: 'film', film: 'wake' }, { type: 'film', film: 'radio' });
    expect(score.play).not.toHaveBeenCalled();
    expect(score.roar).toHaveBeenLastCalledWith(WIND);
    expect(score.radio.mock.calls).toEqual([[true]]);
    on({ type: 'over', film: 'radio' });
    expect(score.radio).toHaveBeenLastCalledWith(false);
    expect(score.roar).toHaveBeenLastCalledWith(0);
    expect(score.play).toHaveBeenCalledWith('waking');
  });
  it('has a part for the walk, the wide view and the first lights', () => {
    on(
      { type: 'over', film: 'radio' },
      { type: 'film', film: 'vista' },
      { type: 'film', film: 'camp' },
    );
    expect(score.play.mock.calls.flat()).toEqual(['waking', 'wide', 'lights']);
  });
  it('keeps still while the ship comes down', () => {
    on({ type: 'step', step: 'crash' }, { type: 'film', film: 'crash' });
    expect(score.play).not.toHaveBeenCalled();
    expect(score.roar).not.toHaveBeenCalled();
  });
  it('is the walk when you pick the story up in the middle, and danger when it comes', () => {
    on({ type: 'step', step: 'ambush' });
    expect(score.play).toHaveBeenCalledWith('walk');
    on({ type: 'rush', foes: ['lizardman'], n: 0 });
    expect(score.danger).toHaveBeenLastCalledWith(true);
    on({ type: 'film', film: 'talk' });
    expect(score.danger).toHaveBeenLastCalledWith(false);
    on({ type: 'lost' });
    expect(score.danger).toHaveBeenLastCalledWith(false);
  });
});
