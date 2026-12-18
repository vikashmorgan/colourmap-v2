import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { made, FakeScene, FakeShowcase, shows } = vi.hoisted(() => {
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
    constructor() {
      made.push(this);
    }
  }
  const shows: { focus: ReturnType<typeof vi.fn>; dispose: ReturnType<typeof vi.fn> }[] = [];
  class FakeShowcase {
    focus = vi.fn();
    resize = vi.fn();
    start = vi.fn();
    dispose = vi.fn();
    constructor() {
      shows.push(this);
    }
  }
  return { made, FakeScene, FakeShowcase, shows };
});

vi.mock('@/components/arena/scene', () => ({ ArenaScene: FakeScene }));
vi.mock('@/components/arena/showcase', () => ({ Showcase: FakeShowcase }));

import Arena, {
  CHAMPION_LINE,
  CREST_LINE,
  LOSE_LINE,
  loadOpponents,
  OPPONENTS_KEY,
  stickVector,
  toggleKind,
  toggleLineup,
  verdict,
} from './Arena';

/** Opens the game and presses Fight in the opponents menu it opens on. */
function start(site = false) {
  const view = render(<Arena site={site} />);
  const menu = screen.getByRole('dialog', { name: 'Choose your opponents' });
  fireEvent.click(within(menu).getByRole('button', { name: 'Fight' }));
  return { ...view, scene: made[0] };
}

/** The status fields every update carries beyond the basics. */
const EXTRA = {
  boss: null,
  bossBeaten: null,
  lineup: null,
  offer: null,
  upgrades: [],
  storm: false,
  matrix: false,
  soaked: false,
};

afterEach(cleanup);

beforeEach(() => {
  made.length = 0;
  shows.length = 0;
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
  const you = { hp: 50, maxHp: 250, kills: 1 };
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
  it('names your opponent as he walks in (his story stays in the menu), and who beat you', () => {
    const lineup = { at: 2, ids: ['krabir', 'vatoctopus'] as ('krabir' | 'vatoctopus')[] };
    const v = verdict({ ...base, arriving: true, lineup }, false);
    expect(v?.text).toBe('Opponent 2: Vatoctopus');
    expect(verdict({ ...base, you: { ...you, hp: 0 }, lineup }, false)?.sub).toBe(
      'Beaten by Vatoctopus',
    );
    expect(verdict({ ...base, waveComing: true, lineup: { ...lineup, at: 1 } }, false)?.text).toBe(
      'Vatoctopus is coming',
    );
  });
  it('crowns the champion and sends the waves on', () => {
    const lineup = { at: 2, ids: ['krabir', 'jim'] as ('krabir' | 'jim')[] };
    expect(
      verdict({ ...base, waveComing: true, bossBeaten: 'Jim Bittar, the big owl', lineup }, false),
    ).toEqual({ text: CHAMPION_LINE, sub: 'Now the waves!', over: false });
    expect(
      verdict(
        {
          ...base,
          waveComing: true,
          bossBeaten: 'Krabir the Crab Man',
          lineup: { at: 1, ids: ['krabir'] },
        },
        false,
      )?.text,
    ).toBe('Krabir the Crab Man is down!');
  });
  it('hails the red crest when Rusty earns it', () => {
    expect(verdict({ ...base, waveComing: true, crest: 'new' }, false)?.sub).toBe(CREST_LINE);
    expect(verdict({ ...base, waveComing: true, crest: 'on' }, false)?.sub).toBeUndefined();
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
  it('opens on the opponents menu, and Fight starts the fight', () => {
    render(<Arena />);
    const scene = made[0];
    expect(scene.start).toHaveBeenCalled();
    expect(scene.reset).not.toHaveBeenCalled();
    const menu = screen.getByRole('dialog', { name: 'Choose your opponents' });
    // No Back until a fight has started.
    expect(within(menu).queryByRole('button', { name: 'Back' })).toBeNull();
    fireEvent.click(within(menu).getByRole('button', { name: 'Fight' }));
    expect(scene.reset).toHaveBeenCalledWith(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('hands keys to the ring', () => {
    const { scene } = start();
    expect(screen.getByRole('heading', { name: 'Delta Clash' })).toBeDefined();
    fireEvent.keyDown(window, { code: 'KeyJ' });
    fireEvent.keyUp(window, { code: 'KeyJ' });
    expect(scene.keyDown).toHaveBeenCalledWith('KeyJ');
    expect(scene.keyUp).toHaveBeenCalledWith('KeyJ');
  });

  it('watches from the opponents menu, and keeps no buttons over the fight', () => {
    render(<Arena />);
    const scene = made[0];
    const menu = screen.getByRole('dialog', { name: 'Choose your opponents' });
    fireEvent.click(within(menu).getByRole('button', { name: 'Watch' }));
    expect(scene.reset).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('button', { name: 'Slash' })).toBeNull();
    for (const name of ['Fight', 'Watch', 'Opponents', 'Start again'])
      expect(screen.queryByRole('button', { name })).toBeNull();
  });

  it('keeps the thumb controls off a keyboard screen, and shows the keys once you fight', () => {
    render(<Arena />);
    expect(screen.queryByText(/J slash/)).toBeNull();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fight' }));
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
    const { scene } = start();
    act(() =>
      scene.onStatus({
        you: { hp: 0, maxHp: 250, kills: 3 },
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
    expect(screen.getByText(/Rusty 0 \/ 250/)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Fight again' }));
    expect(scene.reset).toHaveBeenLastCalledWith(false);
  });

  it('cleans up when it leaves', () => {
    const { unmount } = render(<Arena />);
    unmount();
    expect(made[0].dispose).toHaveBeenCalled();
  });

  it('shows the strongest level standing in each team', () => {
    const { scene } = start();
    act(() =>
      scene.onStatus({
        you: { hp: 120.6, maxHp: 250, kills: 0 },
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
    expect(screen.getByText(/Rusty 121 \/ 250/)).toBeDefined();
  });

  it('tells you when a counter is ready', () => {
    const { scene } = start();
    act(() =>
      scene.onStatus({
        you: { hp: 100, maxHp: 250, kills: 0 },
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
  it('offers Fight again and Choose opponents once the fight is over', () => {
    const { scene } = start();
    act(() =>
      scene.onStatus({
        you: { hp: 0, maxHp: 250, kills: 3 },
        left: { goblins: 2 },
        strongest: {},
        counter: false,
        winner: null,
        wave: 4,
        waveComing: false,
        arriving: false,
        ...EXTRA,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Choose opponents' }));
    expect(screen.getByRole('dialog', { name: 'Choose your opponents' })).toBeDefined();
    // The menu covers the result; Back returns to it.
    expect(screen.queryByRole('button', { name: 'Fight again' })).toBeNull();
  });

  it('sits over the site bars and its + button', () => {
    const { container } = render(<Arena />);
    expect(Number((container.querySelector('main') as HTMLElement).style.zIndex)).toBeGreaterThan(
      1210,
    );
  });

  it('shows the boss bar, the upgrade cards, and picks one', () => {
    const { scene } = start();
    act(() =>
      scene.onStatus({
        you: { hp: 100, maxHp: 250, kills: 4 },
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
    const bar = screen.getByRole('region', { name: 'Boss' });
    expect(bar.textContent).toBe('Krabir the Crab Man');
    // Enraged, his name burns red.
    expect((bar.firstChild as HTMLElement).style.color).toBe('rgb(255, 138, 80)');
    expect(screen.getByText('Crabs 3')).toBeDefined();
    expect(screen.getByText('Sandstorm')).toBeDefined();
    expect(screen.getByText('Soaked')).toBeDefined();
    expect(screen.queryByText('Matrix')).toBeNull();
    expect(screen.getByText('Sharper edge', { selector: 'span[title]' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Fire edge/ }));
    expect(scene.pick).toHaveBeenCalledWith('fire');
    expect(screen.getByRole('button', { name: /Sharper edge/ }).textContent).toMatch(/Taken 1/);
  });

  it('shows the picked hero on the stage with a quote, and keeps the lineup in order', () => {
    render(<Arena />);
    const scene = made[0];
    const menu = screen.getByRole('dialog', { name: 'Choose your opponents' });
    expect(shows).toHaveLength(1);
    // Everyone is in the lineup at first; tap Krabir out, then back in last.
    fireEvent.click(within(menu).getByRole('button', { name: 'Krabir the Crab Man, opponent 1' }));
    let last = scene.setOpponents.mock.calls.at(-1)?.[0];
    expect(last.lineup[0]).toBe('vatoctopus');
    expect(last.lineup).not.toContain('krabir');
    fireEvent.click(within(menu).getByRole('button', { name: 'Krabir the Crab Man' }));
    last = scene.setOpponents.mock.calls.at(-1)?.[0];
    expect(last.lineup.at(-1)).toBe('krabir');
    expect(JSON.parse(window.localStorage.getItem(OPPONENTS_KEY) ?? '{}')).toEqual(last);
    // He steps forward on the stage with one of his entrance lines.
    expect(shows[0].focus).toHaveBeenLastCalledWith('krabir');
    expect(within(menu).getByRole('status').textContent).toMatch(/Krabir/);
    expect(within(menu).getByRole('status').textContent).toMatch(/«/);
    // His story shows in the lineup list.
    const list = within(menu).getByRole('region', { name: 'Your lineup' });
    expect(list.textContent).toMatch(/le plus fort de tous les crabes/);
    fireEvent.click(within(menu).getByRole('button', { name: 'Robots' }));
    expect(scene.setOpponents.mock.calls.at(-1)?.[0].kinds).not.toContain('robots');
    fireEvent.click(within(menu).getByRole('button', { name: 'Fight' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(scene.reset).toHaveBeenLastCalledWith(false);
  });

  it('counts opponents while you fight your lineup, then the waves', () => {
    const { scene } = start();
    const base = {
      you: { hp: 100, maxHp: 250, kills: 0 },
      left: {},
      strongest: {},
      counter: false,
      winner: null,
      waveComing: false,
      arriving: false,
      ...EXTRA,
    };
    act(() => scene.onStatus({ ...base, wave: 2, lineup: { at: 2, ids: ['krabir', 'jim'] } }));
    expect(screen.getByText('Opponent 2 / 2')).toBeDefined();
    act(() => scene.onStatus({ ...base, wave: 1 }));
    expect(screen.getByText('Wave 1')).toBeDefined();
  });

  it('hails the champion and the crest over the upgrade cards', () => {
    const { scene } = start();
    act(() =>
      scene.onStatus({
        you: { hp: 100, maxHp: 250, kills: 0 },
        left: {},
        strongest: {},
        counter: false,
        winner: null,
        wave: 2,
        waveComing: true,
        arriving: false,
        ...EXTRA,
        lineup: { at: 2, ids: ['krabir', 'jim'] },
        bossBeaten: 'Jim Bittar, the big owl',
        offer: ['edge', 'fire', 'mend'],
        crest: 'new',
      }),
    );
    const cards = screen.getByRole('region', { name: 'Pick an upgrade' });
    expect(cards.textContent).toMatch(CHAMPION_LINE);
    expect(cards.textContent).toMatch(CREST_LINE);
  });

  it('starts with the opponents kept on this device', () => {
    window.localStorage.setItem(
      OPPONENTS_KEY,
      JSON.stringify({ kinds: ['goblins'], lineup: ['jim'] }),
    );
    render(<Arena />);
    expect(made[0].setOpponents).toHaveBeenCalledWith({ kinds: ['goblins'], lineup: ['jim'] });
  });

  it('leaves the Garage link out on its own website', () => {
    start(true);
    expect(screen.queryByRole('link', { name: 'Garage' })).toBeNull();
    cleanup();
    start();
    expect(screen.getByRole('link', { name: 'Garage' })).toBeDefined();
  });
});

describe('opponent choices', () => {
  const opp = {
    kinds: ['goblins', 'cacti', 'lizards', 'robots'] as (
      | 'goblins'
      | 'cacti'
      | 'lizards'
      | 'robots'
    )[],
    lineup: ['krabir', 'jim'] as ('krabir' | 'jim' | 'ahmed' | 'vatoctopus')[],
  };
  it('turns kinds off and on, in roster order, never all off', () => {
    const fewer = toggleKind(opp, 'cacti');
    expect(fewer.kinds).toEqual(['goblins', 'lizards', 'robots']);
    expect(toggleKind(fewer, 'cacti').kinds).toEqual(opp.kinds);
    const one = { ...opp, kinds: ['goblins' as const] };
    expect(toggleKind(one, 'goblins')).toBe(one);
  });
  it('adds heroes to the end of the lineup and takes them out, the rest closing up', () => {
    expect(toggleLineup(opp, 'ahmed').lineup).toEqual(['krabir', 'jim', 'ahmed']);
    expect(toggleLineup(opp, 'krabir').lineup).toEqual(['jim']);
    expect(toggleLineup({ ...opp, lineup: [] }, 'vatoctopus').lineup).toEqual(['vatoctopus']);
  });
  it('falls back to everyone when nothing or junk is kept', () => {
    expect(loadOpponents().kinds).toHaveLength(4);
    window.localStorage.setItem(OPPONENTS_KEY, '{not json');
    expect(loadOpponents().lineup).toHaveLength(7);
  });
});
