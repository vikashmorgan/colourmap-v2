import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DuelStatus } from '@/components/blade/scene';
import { STAGES } from '@/lib/art/blade-duel';
import { DEFAULT_BUILD, type RobotBuild, STARTS, toBuild } from '@/lib/art/robot-build';

class FakeScene {
  static made: FakeScene[] = [];
  start = vi.fn();
  static fail = false;
  pad = { x: 0, y: 0, guard: false, view: 0 };
  pressed: string[] = [];
  duel: Record<string, unknown> = { lock: null };
  gaze = [0, 0];
  again = vi.fn();
  dispose = vi.fn();
  resize = vi.fn();
  onStatus: (s: DuelStatus) => void = () => {};
  onEvents: (e: unknown[], ear: unknown) => void = () => {};
  onHum = () => {};
  onPrompt: (at: { x: number; y: number } | null) => void = () => {};
  onFoe: (at: { x: number; y: number } | null) => void = () => {};
  constructor(
    _c: HTMLCanvasElement,
    readonly opts: { stage: number; you?: RobotBuild; place?: (r: unknown) => unknown },
  ) {
    if (FakeScene.fail) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
  press(what: string) {
    this.pressed.push(what);
  }
}
vi.mock('@/components/blade/scene', () => ({ DuelScene: FakeScene }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
const arenaPlace = vi.hoisted(() => vi.fn((id: string) => ({ id })));
vi.mock('@/components/blade/arena-place', () => ({ arenaPlace }));

const moundPlace = vi.hoisted(() => vi.fn((light: boolean) => ({ mound: light })));
vi.mock('@/components/mound/place', () => ({ moundPlace }));

const towerPlace = vi.hoisted(() => vi.fn((_r: unknown, light: boolean) => ({ tower: light })));
vi.mock('@/components/tower/place', () => ({ towerPlace }));
/** The builder has tests of its own: here it only hands over a robot. */
const chosen: RobotBuild = toBuild({ ...DEFAULT_BUILD, ...STARTS[1].build });
vi.mock('@/components/RobotBuilder', () => ({
  default: ({
    fight,
  }: {
    fight: { label: string; build?: RobotBuild; leave: string; onDone: (b: RobotBuild) => void };
  }) => (
    <section aria-label="Choose your robot" data-start={fight.build?.main ?? 'own'}>
      <a href={fight.leave}>Leave</a>
      <button type="button" onClick={() => fight.onDone(chosen)}>
        {fight.label}
      </button>
    </section>
  ),
}));
const music = vi.hoisted(() => ({ start: vi.fn(), follow: vi.fn(), dispose: vi.fn() }));
vi.mock('@/components/tower/music', () => ({
  TowerMusic: class {
    start = music.start;
    follow = music.follow;
    dispose = music.dispose;
  },
}));

import { helperNow } from '@/lib/art/small-robots';
import BladeDuel, { ALONE, keyOf } from './BladeDuel';

const status = (o: Partial<DuelStatus> = {}): DuelStatus => ({
  life: 1,
  charge: 0,
  power: 'Weightless',
  stage: 0,
  rival: null,
  boss: null,
  balance: 1,
  theirs: null,
  sand: null,
  prompt: null,
  special: false,
  lock: 0,
  hung: 0,
  over: 'none',
  ...o,
});
async function mount() {
  render(<BladeDuel />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return FakeScene.made[0];
}

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.fail = false;
  window.history.replaceState(null, '', '/?place=ball');
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  sessionStorage.clear();
  localStorage.clear();
});

describe('the blade fight on screen', () => {
  it('has a button for each thing you can do', async () => {
    const s = await mount();
    for (const [name, what] of [
      ['Strike', 'strike'],
      ['Jump', 'jump'],
      ['Force', 'push'],
    ]) {
      fireEvent.pointerDown(screen.getByRole('button', { name }));
      expect(s.pressed.at(-1)).toBe(what);
    }
    const guard = screen.getByRole('button', { name: 'Guard' });
    fireEvent.pointerDown(guard);
    expect(s.pad.guard).toBe(true);
    fireEvent.pointerUp(guard);
    expect(s.pad.guard).toBe(false);
  });

  it('walks with the thumb, keeping the guard up', async () => {
    const s = await mount();
    const stick = screen.getByTestId('stick');
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 100, clientY: 500 });
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: 100, clientY: 400 });
    expect(s.pad.y).toBe(1);
    fireEvent.pointerUp(stick, { pointerId: 1 });
    expect(s.pad).toMatchObject({ x: 0, y: 0 });
  });

  it('plays from the keys too', async () => {
    const s = await mount();
    fireEvent.keyDown(window, { key: 'w' });
    expect(s.pad.y).toBe(1);
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyDown(window, { key: 'j' });
    fireEvent.keyDown(window, { key: 'j', repeat: true });
    expect(s.pressed).toEqual(['jump', 'strike']);
    fireEvent.keyDown(window, { key: 'Shift' });
    expect(s.pad.guard).toBe(true);
    fireEvent.blur(window);
    expect(s.pad).toMatchObject({ y: 0, guard: false });
    expect(keyOf('l')).toBe('push');
    expect(keyOf('w')).toBeNull();
  });

  it.each([
    ['finish', 'Finish', 'strike'],
    ['lock', 'Tap tap', 'strike'],
    ['jump', 'Jump', 'jump'],
    ['push', 'Push', 'push'],
  ] as const)('brings up a button to %s', async (kind, word, what) => {
    const s = await mount();
    act(() => s.onStatus(status({ prompt: { kind, foe: 1 } })));
    const b = screen.getByTestId('prompt');
    expect(b.textContent).toBe(word);
    act(() => s.onPrompt({ x: 2, y: 0.4 }));
    expect(b.style.left).toBe('84%');
    fireEvent.pointerDown(b);
    expect(s.pressed).toEqual([what]);
  });

  it('puts the button low in the middle while blades are locked, and any tap pushes', async () => {
    const s = await mount();
    s.duel.lock = {};
    act(() => {
      s.onStatus(status({ prompt: { kind: 'lock', foe: 1 }, lock: 0.5 }));
      s.onPrompt({ x: 0.7, y: 0.3 });
    });
    const button = screen.getByTestId('prompt');
    expect(button.style.left).toBe('50%');
    expect(button.style.bottom).not.toBe('');
    expect(screen.getByRole('navigation', { name: 'Fight' }).style.opacity).toBe('0.18');
    fireEvent.pointerDown(screen.getByTestId('blade-canvas'));
    expect(s.pressed).toEqual(['strike']);
    // The button itself counts once.
    fireEvent.pointerDown(button);
    expect(s.pressed).toEqual(['strike', 'strike']);
    act(() => s.onStatus(status()));
    fireEvent.pointerDown(screen.getByTestId('blade-canvas'));
    expect(s.pressed).toHaveLength(2);
    expect(screen.getByRole('navigation', { name: 'Fight' }).style.opacity).toBe('1');
  });

  it.each([
    ['the fight ends', { over: 'down' as const }],
    ['the button goes away', {}],
  ])('lets the guard down when %s under the thumb', async (_, after) => {
    const s = await mount();
    act(() => s.onStatus(status({ prompt: { kind: 'guard', foe: 1 } })));
    const which = 'over' in after ? screen.getByRole('navigation', { name: 'Fight' }) : null;
    const button = which
      ? [...which.querySelectorAll('button')].find((b) => b.textContent === 'Guard')
      : screen.getByTestId('prompt');
    fireEvent.pointerDown(button as Element);
    expect(s.pad.guard).toBe(true);
    // Something else on the panel changes: it stays up.
    act(() => s.onStatus(status({ prompt: { kind: 'guard', foe: 1 }, life: 0.5 })));
    expect(s.pad.guard).toBe(true);
    act(() => s.onStatus(status(after)));
    expect(s.pad.guard).toBe(false);
  });

  it('holds the guard from the button that comes up', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ prompt: { kind: 'guard', foe: 1 } })));
    fireEvent.pointerDown(screen.getByTestId('prompt'));
    expect(s.pad.guard).toBe(true);
    fireEvent.pointerUp(screen.getByTestId('prompt'));
    expect(s.pad.guard).toBe(false);
  });

  it('shows both lives, and when the Force is full', async () => {
    const s = await mount();
    expect(screen.queryByRole('meter', { name: 'Eclipse' })).toBeNull();
    act(() => s.onStatus(status({ life: 0.4, rival: 0.7, charge: 1 })));
    expect((screen.getByRole('meter', { name: 'Your life' }) as HTMLMeterElement).value).toBe(0.4);
    expect((screen.getByRole('meter', { name: 'Eclipse' }) as HTMLMeterElement).value).toBe(0.7);
    expect(screen.getByRole('button', { name: 'Force, Weightless ready' })).toBeDefined();
  });

  it('shows balance: yours, a boss’s under its life, and anyone else’s over their head', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ balance: 0.6, theirs: 0.3 })));
    const meter = (name: string) => screen.getByRole('meter', { name }) as HTMLMeterElement;
    expect(meter('Your balance').value).toBe(0.6);
    const over = screen.getByTestId('foe-balance');
    act(() => s.onFoe({ x: 0.25, y: 0.4 }));
    expect(over.style.left).toBe('25%');
    act(() => s.onFoe(null));
    expect(over.style.visibility).toBe('hidden');
    act(() => s.onStatus(status({ rival: 1, boss: 'hask', theirs: 0.3 })));
    expect(meter('Balance of Captain Hask').value).toBe(0.3);
    expect(screen.queryByTestId('foe-balance')).toBeNull();
  });

  it('has the two sand powers where there is sand, and says how much you hold', async () => {
    const s = await mount();
    act(() => s.onStatus(status()));
    expect(screen.queryByRole('button', { name: /handfuls/ })).toBeNull();
    act(() => s.onStatus(status({ sand: 2 })));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Pulse, 2 of 3 handfuls' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Sand, 2 of 3 handfuls' }));
    expect(s.pressed).toEqual(['pulse', 'sand']);
    expect([keyOf('q'), keyOf('R')]).toEqual(['pulse', 'sand']);
  });

  it('closes a ring round the call as the blow comes nearer', async () => {
    const s = await mount();
    const ring = (left: number) => {
      act(() => s.onStatus(status({ prompt: { kind: 'guard', foe: 1, left } })));
      return Number(/scale\((.+)\)/.exec(screen.getByTestId('closing').style.transform)?.[1]);
    };
    expect(ring(0.5)).toBeGreaterThan(ring(0.2));
    expect(ring(0)).toBe(1);
    act(() => s.onStatus(status({ prompt: { kind: 'finish', foe: 1 } })));
    expect(screen.queryByTestId('closing')).toBeNull();
  });

  it('brings up the one special button when there is something to take, and only then', async () => {
    const s = await mount();
    act(() => s.onStatus(status()));
    expect(screen.queryByRole('button', { name: 'Special' })).toBeNull();
    // A blow on its way does not take it away again.
    act(() => s.onStatus(status({ special: true, prompt: { kind: 'guard', foe: 1, left: 0.4 } })));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Special' }));
    expect(s.pressed).toEqual(['special']);
    expect(keyOf('x')).toBe('special');
    act(() => s.onStatus(status({ special: true, over: 'won' })));
    expect(screen.queryByRole('button', { name: 'Special' })).toBeNull();
  });

  it('writes the name of a combo as it goes off, then takes it away', async () => {
    const s = await mount();
    vi.useFakeTimers();
    act(() => s.onEvents([{ type: 'combo', combo: 'moonrise' }], { pos: [0, 0], view: 0 }));
    expect(screen.getByTestId('combo').textContent).toContain('Moonrise');
    act(() => vi.advanceTimersByTime(1600));
    expect(screen.queryByTestId('combo')).toBeNull();
  });

  it('opens the combos to learn and goes back to the fight', async () => {
    await mount();
    fireEvent.click(await screen.findByRole('button', { name: 'Combos' }));
    expect(screen.getByRole('dialog', { name: 'Combos' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Back to the fight' }));
    expect(screen.queryByRole('dialog', { name: 'Combos' })).toBeNull();
  });

  it('names who comes, then takes the name away', async () => {
    const s = await mount();
    vi.useFakeTimers();
    act(() => s.onEvents([{ type: 'stage', stage: 1, name: 'The brute' }], {}));
    expect(screen.getByTestId('stage').textContent).toBe('The brute');
    act(() => vi.advanceTimersByTime(2300));
    expect(screen.queryByTestId('stage')).toBeNull();
  });

  it('lets the last cut be seen before it says how it ended', async () => {
    const s = await mount();
    vi.useFakeTimers();
    act(() => s.onStatus(status({ over: 'won' })));
    expect(screen.queryByTestId('over')).toBeNull();
    act(() => vi.advanceTimersByTime(3100));
    expect(screen.getByTestId('over').textContent).toContain('Eclipse is broken.');
    fireEvent.click(screen.getByRole('button', { name: 'Fight again' }));
    expect(s.again).toHaveBeenCalled();
    act(() => s.onStatus(status()));
    expect(screen.queryByTestId('over')).toBeNull();
    act(() => s.onStatus(status({ over: 'down' })));
    act(() => vi.advanceTimersByTime(1500));
    expect(screen.getByRole('button', { name: 'Get up' })).toBeDefined();
  });

  it('clears the mine when you win there, and a small robot comes with you', async () => {
    window.localStorage.removeItem('drive.smallRobot');
    window.history.replaceState(null, '', '/?place=mine');
    const s = await mount();
    vi.useFakeTimers();
    act(() => s.onStatus(status({ over: 'down' })));
    expect(helperNow()).toBeNull();
    act(() => s.onStatus(status({ over: 'won' })));
    act(() => vi.advanceTimersByTime(3100));
    expect(helperNow()).not.toBeNull();
    expect(screen.getByTestId('over').textContent).toContain('A small robot comes with you now.');
    expect(screen.getByRole('link', { name: 'Meet your small robot' }).getAttribute('href')).toBe(
      '/small-robots',
    );
    act(() => s.onStatus(status()));
    act(() => s.onStatus(status({ over: 'won' })));
    act(() => vi.advanceTimersByTime(3100));
    expect(screen.getByRole('link', { name: 'Your small robot' })).toBeDefined();
    expect(screen.getByTestId('over').textContent).not.toContain('comes with you now');
  });

  it('starts at the stage the address names, within reason', async () => {
    window.history.replaceState(null, '', '/?place=ball&stage=99');
    expect((await mount()).opts.stage).toBe(STAGES.length - 1);
  });

  it('asks where to fight, and builds the arena you choose', async () => {
    window.history.replaceState(null, '', '/');
    render(<BladeDuel />);
    fireEvent.click(await screen.findByRole('button', { name: 'Choose your arena' }));
    const choice = await screen.findByRole('region', { name: 'Where to fight' });
    // Nine places.
    expect(choice.querySelectorAll('button')).toHaveLength(9);
    expect(FakeScene.made).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /The Ring Temple/ }));
    await waitFor(() => expect(FakeScene.made).toHaveLength(1));
    expect(screen.queryByRole('region', { name: 'Where to fight' })).toBeNull();
    const paper = {};
    expect(FakeScene.made[0].opts.place?.(paper)).toEqual({ id: 'temple' });
    expect(arenaPlace).toHaveBeenCalledWith('temple', paper, false);
  });

  it('asks who you fight as first, fights as that one, and remembers it', async () => {
    window.history.replaceState(null, '', '/');
    render(<BladeDuel />);
    const first = await screen.findByRole('region', { name: 'Choose your robot' });
    expect(first.dataset.start).toBe('own');
    expect(screen.getAllByRole('link', { name: 'Leave' })).toHaveLength(1);
    expect(screen.queryByRole('region', { name: 'Where to fight' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Choose your arena' }));
    fireEvent.click(await screen.findByRole('button', { name: /The Ring Temple/ }));
    await waitFor(() => expect(FakeScene.made).toHaveLength(1));
    expect(FakeScene.made[0].opts.you).toEqual(chosen);
    cleanup();
    FakeScene.made = [];
    // A link that names a place goes straight in with the one you chose last.
    window.history.replaceState(null, '', '/?place=ball');
    expect((await mount()).opts.you).toEqual(chosen);
  });

  it('lets you be somebody else when it is over', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ over: 'down' })));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Another robot' }, { timeout: 3000 }),
    );
    expect(s.dispose).toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'Choose your arena' }));
    fireEvent.click(await screen.findByRole('button', { name: /Red Halo/ }));
    await waitFor(() => expect(FakeScene.made).toHaveLength(2));
    expect(FakeScene.made[1].opts.you).toEqual(chosen);
  });

  it('puts the name of the boss over its life', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ rival: 1, boss: 'hask' })));
    expect(screen.getByRole('meter', { name: 'Captain Hask' })).toBeDefined();
    act(() => s.onStatus(status({ rival: 1, boss: 'regent' })));
    expect(screen.getByRole('meter', { name: 'The Regent' })).toBeDefined();
  });

  it('lets you go and fight somewhere else when it is over', async () => {
    const s = await mount();
    expect(s.opts.place).toBeUndefined();
    act(() => s.onStatus(status({ over: 'down' })));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Another place' }, { timeout: 3000 }),
    );
    expect(s.dispose).toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: /The Miners’ Market/ }));
    await waitFor(() => expect(FakeScene.made).toHaveLength(2));
    expect(screen.queryByTestId('over')).toBeNull();
  });

  it('says so when there is no WebGL', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    FakeScene.fail = true;
    render(<BladeDuel />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/WebGL/);
    quiet.mockRestore();
  });

  it('goes back to the fights when opened from there', () => {
    render(<BladeDuel fights />);
    expect(screen.getByRole('link', { name: 'Leave' }).getAttribute('href')).toBe('/fights');
  });

  it('keeps the way out over the atom while the place is made', () => {
    render(<BladeDuel hunt />);
    const leave = screen.getByRole('link', { name: 'Leave' });
    const atom = screen.getByTestId('atom');
    // What comes later in the page lies on top.
    expect(atom.compareDocumentPosition(leave) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('goes straight to the mounds on a hunt, with a queen at the end of it', async () => {
    window.history.replaceState(null, '', '/mound-hunt?stage=9');
    render(<BladeDuel hunt />);
    await waitFor(() => expect(FakeScene.made).toHaveLength(1));
    const s = FakeScene.made[0];
    expect(screen.queryByRole('region', { name: 'Where to fight' })).toBeNull();
    expect(s.opts.stage).toBe(3);
    expect(s.opts.place?.({})).toEqual({ mound: false });
    await screen.findByRole('navigation', { name: 'Fight' });
    act(() => s.onEvents([{ type: 'open', stage: 1 }], { pos: [0, 0], view: 0 }));
    expect(screen.getByTestId('stage').textContent).toBe('The way is open');
    act(() => s.onStatus(status({ rival: 0.5 })));
    expect(screen.getByLabelText('The queen')).toBeDefined();
    act(() => s.onStatus(status({ over: 'won' })));
    const over = await screen.findByTestId('over', {}, { timeout: 4000 });
    expect(over.textContent).toContain('The queen is gone.');
    expect(screen.queryByRole('button', { name: 'Another place' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Leave' }).getAttribute('href')).toBe('/fights');
  });

  it('puts everything away when you leave', async () => {
    const s = await mount();
    expect(screen.getByRole('link', { name: 'Leave' }).getAttribute('href')).toBe(
      '/geometry-field/mothership',
    );
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
  });
});

describe('the radio tower', () => {
  const at = (stage: number, wait: number, pos: [number, number], foes: object[] = []) => ({
    lock: null,
    stage,
    wait,
    foes,
    you: { pos },
  });
  async function climb(onDone?: () => void) {
    render(<BladeDuel tower onDone={onDone} />);
    await waitFor(() => expect(FakeScene.made).toHaveLength(1));
    return FakeScene.made[0];
  }

  it('opens on its own mountain, whatever the address says, with its own music', async () => {
    const s = await climb();
    expect(s.opts.place?.('renderer')).toEqual({ tower: false });
    expect(towerPlace).toHaveBeenCalledWith('renderer', false);
    s.duel = at(0, -1, [0, 0], [{}]);
    act(() => s.onStatus(status({ rival: 0.5 })));
    expect(music.follow).toHaveBeenLastCalledWith({ fighting: true, won: false, out: false });
    expect(screen.getByLabelText('The operator')).toBeTruthy();
    fireEvent.pointerDown(window);
    expect(music.start).toHaveBeenCalled();
  });

  it('puts the fight away once the last robot is down', async () => {
    const s = await climb();
    s.duel = at(3, 1, [0, 0]);
    act(() => {
      s.onStatus(status());
      s.onEvents([{ type: 'open', stage: 4 }], {});
    });
    expect(screen.queryByRole('button', { name: 'Strike' })).toBeNull();
    expect(screen.getByTestId('stage').textContent).toBe('The tower is yours');
    act(() => s.onEvents([{ type: 'rise' }], {}));
    expect(screen.getByTestId('dark').style.opacity).toBe('1');
    await waitFor(() => expect(screen.getByTestId('dark').style.opacity).toBe('0'));
  });

  it('leaves you alone with the view, lets you look round, then offers the way down', async () => {
    const done = vi.fn();
    const s = await climb(done);
    vi.useFakeTimers();
    s.pad.y = 1;
    s.duel = at(5, -1, [250, -9]);
    act(() => s.onStatus(status({ over: 'won' })));
    expect(s.pad.y).toBe(0);
    expect(screen.queryByTestId('over')).toBeNull();
    const view = screen.getByTestId('view');
    fireEvent.pointerDown(view, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(view, { pointerId: 1, clientX: 0, clientY: 100 });
    fireEvent.pointerUp(view, { pointerId: 1 });
    expect(s.gaze[0]).toBeCloseTo(0.4);
    act(() => vi.advanceTimersByTime(ALONE));
    fireEvent.click(screen.getByRole('button', { name: 'Climb down' }));
    expect(done).toHaveBeenCalledOnce();
  });
});
