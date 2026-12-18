import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { made, FakeScene } = vi.hoisted(() => {
  const made: InstanceType<typeof FakeScene>[] = [];
  class FakeScene {
    pad = { mx: 0, mz: 0, block: false };
    onStatus: (s: unknown) => void = () => {};
    onEvent = () => {};
    reset = vi.fn();
    start = vi.fn();
    resize = vi.fn();
    dispose = vi.fn();
    keyDown = vi.fn();
    keyUp = vi.fn();
    press = vi.fn();
    pick = vi.fn();
    setOpponents = vi.fn();
    fightBoss = vi.fn();
    constructor() {
      made.push(this);
    }
  }
  return { made, FakeScene };
});

vi.mock('@/components/arena/scene', () => ({ ArenaScene: FakeScene }));

import Arena, {
  LOSE_LINE,
  loadOpponents,
  OPPONENTS_KEY,
  stickVector,
  toggleBoss,
  toggleKind,
  verdict,
} from './Arena';

/** The status fields every update carries beyond the basics. */
const EXTRA = {
  boss: null,
  bossBeaten: null,
  offer: null,
  upgrades: [],
  storm: false,
  matrix: false,
  soaked: false,
};

afterEach(cleanup);

beforeEach(() => {
  made.length = 0;
  window.localStorage.clear();
});

describe('stickVector', () => {
  it('ignores a tiny wobble in the middle', () => {
    expect(stickVector(3, -4)).toEqual({ x: 0, y: 0 });
  });
  it('grows with the drag and tops out at full speed', () => {
    expect(stickVector(32, 0).x).toBeCloseTo(0.5);
    const far = stickVector(300, 400);
    expect(Math.hypot(far.x, far.y)).toBeCloseTo(1);
    expect(far.y).toBeGreaterThan(far.x);
  });
});

describe('verdict', () => {
  const you = { hp: 50, maxHp: 160, kills: 1 };
  const base = {
    you,
    left: {},
    strongest: {},
    counter: false,
    winner: null,
    wave: 2,
    waveComing: false,
    arriving: false,
    ...EXTRA,
  };
  it('says nothing while a wave is being fought', () => {
    expect(verdict(base, false)).toBeNull();
  });
  it('names the wave while it marches in', () => {
    expect(verdict({ ...base, arriving: true }, false)).toEqual({ text: 'Wave 2', over: false });
  });
  it('says when a wave is cleared and the next is coming', () => {
    expect(verdict({ ...base, waveComing: true }, false)).toEqual({
      text: 'Wave 2 cleared · wave 3 coming',
      over: false,
    });
  });
  it('says you got martyred, and on which wave', () => {
    expect(verdict({ ...base, you: { ...you, hp: 0 } }, false)).toEqual({
      text: "Tu t'es fait martyriser.",
      sub: 'You fell on wave 2',
      over: true,
    });
  });
  it('cheers a beaten boss in a boss fight', () => {
    expect(verdict({ ...base, bossBeaten: 'Krabir the Crab Man' }, false)).toEqual({
      text: 'Krabir the Crab Man is down!',
      over: true,
    });
  });
  it('names the boss as he walks in for a boss fight, and who beat you', () => {
    expect(verdict({ ...base, arriving: true }, false, 'Vatoctopus')).toEqual({
      text: 'Vatoctopus',
      over: false,
    });
    expect(verdict({ ...base, you: { ...you, hp: 0 } }, false, 'Vatoctopus')?.sub).toBe(
      'Beaten by Vatoctopus',
    );
  });
  it('stays quiet while upgrade cards are up', () => {
    expect(verdict({ ...base, waveComing: true, offer: ['edge'] }, false)).toBeNull();
  });
  it('names the last team standing in Watch', () => {
    expect(verdict({ ...base, you: null, winner: 'goblins', wave: null }, true)).toEqual({
      text: 'Goblins win the ring',
      over: true,
    });
  });
});

describe('Arena', () => {
  it('starts a fight and hands keys to the ring', () => {
    render(<Arena />);
    const scene = made[0];
    expect(scene.start).toHaveBeenCalled();
    expect(scene.reset).toHaveBeenCalledWith(false);
    expect(screen.getByRole('heading', { name: 'Delta Clash' })).toBeDefined();
    fireEvent.keyDown(window, { code: 'KeyJ' });
    fireEvent.keyUp(window, { code: 'KeyJ' });
    expect(scene.keyDown).toHaveBeenCalledWith('KeyJ');
    expect(scene.keyUp).toHaveBeenCalledWith('KeyJ');
  });

  it('switches to Watch and back', () => {
    render(<Arena />);
    const scene = made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Watch' }));
    expect(scene.reset).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('button', { name: 'Slash' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Fight' }));
    expect(scene.reset).toHaveBeenLastCalledWith(false);
  });

  it('keeps the thumb controls off a keyboard screen', () => {
    render(<Arena />);
    expect(screen.queryByRole('button', { name: 'Slash' })).toBeNull();
    expect(screen.getByText(/J slash/)).toBeDefined();
  });

  it('brings in the thumb controls as soon as the screen is touched', () => {
    render(<Arena />);
    act(() => {
      window.dispatchEvent(new Event('touchstart'));
    });
    expect(screen.getByRole('button', { name: 'Slash' })).toBeDefined();
    expect(screen.getByTestId('thumb-stick')).toBeDefined();
    expect(screen.queryByText(/J slash/)).toBeNull();
  });

  it('moves you with the thumb stick and stops when the thumb lifts', () => {
    render(<Arena />);
    act(() => {
      window.dispatchEvent(new Event('touchstart'));
    });
    const scene = made[0];
    const pad = screen.getByTestId('thumb-stick');
    fireEvent.pointerDown(pad, { pointerId: 1, clientX: 100, clientY: 500 });
    fireEvent.pointerMove(pad, { pointerId: 1, clientX: 300, clientY: 500 });
    expect(scene.pad.mx).toBeCloseTo(1);
    expect(scene.pad.mz).toBeCloseTo(0);
    fireEvent.pointerUp(pad, { pointerId: 1 });
    expect(scene.pad.mx).toBe(0);
  });

  it('sends the on-screen buttons to the ring', () => {
    render(<Arena />);
    act(() => {
      window.dispatchEvent(new Event('touchstart'));
    });
    const scene = made[0];
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Slash' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Heavy' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Roll left' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Hop back' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Roll right' }));
    expect(scene.press.mock.calls.map((c) => c[0])).toEqual([
      'slash',
      'heavy',
      'left',
      'back',
      'right',
    ]);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Block' }));
    expect(scene.pad.block).toBe(true);
    fireEvent.pointerUp(screen.getByRole('button', { name: 'Block' }));
    expect(scene.pad.block).toBe(false);
  });

  it('shows the result and starts again', () => {
    render(<Arena />);
    const scene = made[0];
    act(() =>
      scene.onStatus({
        you: { hp: 0, maxHp: 160, kills: 3 },
        left: { goblins: 2 },
        strongest: { goblins: 1 },
        counter: false,
        winner: null,
        wave: 4,
        waveComing: false,
        arriving: false,
        ...EXTRA,
      }),
    );
    expect(screen.getByRole('status').textContent).toMatch(LOSE_LINE);
    expect(screen.getByRole('status').textContent).toMatch(/You fell on wave 4/);
    expect(screen.getByText('Wave 4')).toBeDefined();
    expect(screen.getByText(/3 down/)).toBeDefined();
    expect(screen.getByText(/Rusty 0 \/ 160/)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Fight again' }));
    expect(scene.reset).toHaveBeenLastCalledWith(false);
  });

  it('cleans up when it leaves', () => {
    const { unmount } = render(<Arena />);
    unmount();
    expect(made[0].dispose).toHaveBeenCalled();
  });

  it('shows the strongest level standing in each team', () => {
    render(<Arena />);
    const scene = made[0];
    act(() =>
      scene.onStatus({
        you: { hp: 120.6, maxHp: 160, kills: 0 },
        left: { goblins: 2, lizards: 1 },
        strongest: { goblins: 1, lizards: 3 },
        counter: false,
        winner: null,
        wave: 7,
        waveComing: false,
        arriving: false,
        ...EXTRA,
      }),
    );
    expect(screen.getByText(/Lv III/)).toBeDefined();
    expect(screen.queryByText(/Lv I$/)).toBeNull();
    expect(screen.getByText(/Rusty 121 \/ 160/)).toBeDefined();
  });

  it('tells you when a counter is ready', () => {
    render(<Arena />);
    const scene = made[0];
    act(() =>
      scene.onStatus({
        you: { hp: 100, maxHp: 160, kills: 0 },
        left: {},
        strongest: {},
        counter: true,
        winner: null,
        wave: 2,
        waveComing: false,
        arriving: false,
        ...EXTRA,
      }),
    );
    expect(screen.getByRole('note').textContent).toMatch(/Counter/);
  });
  it('has a Start again button that restarts the fight', () => {
    render(<Arena />);
    const scene = made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Start again' }));
    expect(scene.reset).toHaveBeenLastCalledWith(false);
  });

  it('sits over the site bars and its + button', () => {
    const { container } = render(<Arena />);
    expect(Number((container.querySelector('main') as HTMLElement).style.zIndex)).toBeGreaterThan(
      1210,
    );
  });

  it('shows the boss bar, the upgrade cards, and picks one', () => {
    render(<Arena />);
    const scene = made[0];
    act(() =>
      scene.onStatus({
        you: { hp: 100, maxHp: 160, kills: 4 },
        left: { delta: 1, crabs: 3 },
        strongest: {},
        counter: false,
        winner: null,
        wave: 5,
        waveComing: true,
        arriving: false,
        ...EXTRA,
        boss: { title: 'Krabir the Crab Man', hp: 100, maxHp: 400, rage: true },
        offer: ['edge', 'fire', 'mend'],
        upgrades: ['edge'],
        storm: true,
        soaked: true,
      }),
    );
    expect(screen.getByRole('region', { name: 'Boss' }).textContent).toMatch(/Krabir.*enraged/);
    expect(screen.getByText('Crabs 3')).toBeDefined();
    expect(screen.getByText('Sandstorm')).toBeDefined();
    expect(screen.getByText('Soaked')).toBeDefined();
    expect(screen.queryByText('Matrix')).toBeNull();
    expect(screen.getByText('Sharper edge', { selector: 'span[title]' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Fire edge/ }));
    expect(scene.pick).toHaveBeenCalledWith('fire');
    expect(screen.getByRole('button', { name: /Sharper edge/ }).textContent).toMatch(/Taken 1/);
  });

  it('chooses opponents, keeps them, and starts a boss fight', () => {
    render(<Arena />);
    const scene = made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Opponents' }));
    const sheet = screen.getByRole('dialog', { name: 'Opponents' });
    expect(sheet).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Robots' }));
    fireEvent.click(screen.getByRole('button', { name: 'Krabir' }));
    const last = scene.setOpponents.mock.calls.at(-1)?.[0];
    expect(last.kinds).not.toContain('robots');
    expect(last.bosses).not.toContain('krabir');
    expect(JSON.parse(window.localStorage.getItem(OPPONENTS_KEY) ?? '{}')).toEqual(last);
    fireEvent.click(screen.getByRole('button', { name: 'Fight Vatoctopus now' }));
    expect(scene.fightBoss).toHaveBeenCalledWith('vatoctopus');
    expect(screen.queryByRole('dialog')).toBeNull();
    // A boss fight has no wave count; Start again goes back to the waves.
    expect(screen.queryByText(/^Wave \d/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Start again' }));
    expect(screen.getByText('Wave 1')).toBeDefined();
  });

  it('starts with the opponents kept on this device', () => {
    window.localStorage.setItem(OPPONENTS_KEY, JSON.stringify({ kinds: ['goblins'], bosses: [] }));
    render(<Arena />);
    expect(made[0].setOpponents).toHaveBeenCalledWith({ kinds: ['goblins'], bosses: [] });
  });
});

describe('opponent choices', () => {
  const all = {
    kinds: ['goblins', 'cacti', 'lizards', 'robots'],
    bosses: ['krabir', 'jim'],
  } as const;
  const opp = { kinds: [...all.kinds], bosses: [...all.bosses] };
  it('turns kinds off and on, in roster order, never all off', () => {
    const fewer = toggleKind(opp, 'cacti');
    expect(fewer.kinds).toEqual(['goblins', 'lizards', 'robots']);
    expect(toggleKind(fewer, 'cacti').kinds).toEqual(opp.kinds);
    const one = { ...opp, kinds: ['goblins' as const] };
    expect(toggleKind(one, 'goblins')).toBe(one);
  });
  it('turns bosses off and on, and can have none', () => {
    expect(toggleBoss(opp, 'jim').bosses).toEqual(['krabir']);
    expect(toggleBoss({ ...opp, bosses: [] }, 'ahmed').bosses).toEqual(['ahmed']);
    expect(toggleBoss(opp, 'vatoctopus').bosses).toEqual(['krabir', 'vatoctopus', 'jim']);
  });
  it('falls back to everyone when nothing or junk is kept', () => {
    expect(loadOpponents().kinds).toHaveLength(4);
    window.localStorage.setItem(OPPONENTS_KEY, '{not json');
    expect(loadOpponents().bosses).toHaveLength(6);
  });
});
