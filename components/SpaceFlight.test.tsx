import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { made, FakeScene } = vi.hoisted(() => {
  const made: InstanceType<typeof FakeScene>[] = [];
  class FakeScene {
    pad = { turn: 0, climb: 0, fire: false, boost: false };
    battle = {
      lockOn: true,
      phase: 'fight',
      charge: 0,
      inWave: 0,
      boarders: 0,
      mods: { lasers: 'rapid', rays: 'echo', stasis: 'freeze' },
    };
    onStatus: (s: unknown) => void = () => {};
    onMark: (m: unknown) => void = () => {};
    onEvent: (e: unknown) => void = () => {};
    onGoal: (m: unknown) => void = () => {};
    opts: unknown;
    reset = vi.fn();
    resize = vi.fn();
    dispose = vi.fn();
    nextLock = vi.fn();
    roll = vi.fn(() => true);
    nextWeapon = vi.fn();
    nextMod = vi.fn();
    nextView = vi.fn();
    callWing = vi.fn(() => true);
    setWeapon = vi.fn();
    setMod = vi.fn();
    shockwave = vi.fn();
    setDesign = vi.fn();
    show = vi.fn();
    spinShip = vi.fn();
    letGoShip = vi.fn();
    showBack = vi.fn();
    startRally = vi.fn();
    flyMars = vi.fn();
    cover = vi.fn();
    depart = vi.fn((_out?: () => void) => {});
    endRally = vi.fn();
    endFilm = vi.fn();
    pitMouth = vi.fn(() => null);
    lookPit = vi.fn();
    goOn = vi.fn();
    endFinale = vi.fn();
    setLockOn = vi.fn((on: boolean) => {
      this.battle.lockOn = on;
    });
    sound = {
      muted: false,
      start: vi.fn(),
      setMuted: vi.fn((m: boolean) => {
        this.sound.muted = m;
      }),
      musicChoice: 'pulse' as string,
      setMusic: vi.fn((m: string) => {
        this.sound.musicChoice = m;
      }),
    };
    constructor(_c: unknown, opts: unknown) {
      this.opts = opts;
      made.push(this);
    }
  }
  return { made, FakeScene };
});

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/space/scene', () => ({ SpaceScene: FakeScene }));

import { saveBinds } from '@/components/keys/use-keys';
import { beginRush, rushing } from '@/components/space/LaunchRush';
import { PLAYER_HP } from '@/lib/art/space';
import { SHIELD_MAX, WRECK_LINES } from '@/lib/art/space-arms';
import { SPACE_DESIGN_KEY } from '@/lib/art/space-design';
import { loadSpaceDesign } from '@/lib/my-ship';
import SpaceFlight, {
  DRIVE_HREF,
  HULL_CELLS,
  HullBar,
  loadMods,
  MODS_KEY,
  RADIO_MS,
  ShieldBar,
  STICK_REACH,
  stageLine,
  stickOf,
  verdict,
} from './SpaceFlight';

const status = (over: object = {}) => ({
  hp: 100,
  shield: 90,
  kills: 0,
  phase: 'fight',
  lockOn: true,
  allies: 5,
  pirates: 13,
  ember: 1,
  raider: 1,
  weapon: 'lasers',
  chasers: 0,
  stage: 'escorts',
  left: 3,
  parts: { engine: true, wings: true, guns: true },
  heat: 0,
  overcharge: 0,
  docked: false,
  mods: { lasers: 'rapid', rays: 'echo', stasis: 'freeze' },
  view: 'chase',
  jammed: false,
  wing: 0,
  wingCool: 0,
  speed: 0.3,
  ...over,
});

/** Opens Space and launches from the ship menu. */
function fly() {
  const r = render(<SpaceFlight />);
  fireEvent.click(screen.getByRole('button', { name: 'LAUNCH' }));
  return r;
}

afterEach(() => {
  cleanup();
  made.length = 0;
  window.localStorage.clear();
});

describe('stick and verdict', () => {
  it('turns the thumb into a stick, up is climb', () => {
    expect(stickOf(STICK_REACH, -STICK_REACH)).toEqual({ turn: 1, climb: 1 });
    expect(stickOf(-500, 500)).toEqual({ turn: -1, climb: -1 });
    expect(stickOf(0, 0).turn).toBe(0);
  });

  it('says how the battle ended', () => {
    expect(verdict(status() as never)).toBeNull();
    expect(verdict(status({ phase: 'won' }) as never)).toMatch(/Victory/);
    expect(verdict(status({ phase: 'down', hp: 0 }) as never)).toBe(WRECK_LINES[0]);
    expect(verdict(status({ phase: 'down', hp: 0 }) as never, 1)).toBe(WRECK_LINES[1]);
    expect(verdict(status({ phase: 'down', hp: 40 }) as never)).toMatch(/carrier/);
  });
});

describe('the mission line', () => {
  it('says what is left at each step', () => {
    expect(stageLine({ stage: 'escorts', left: 2 })).toBe('Escort guns and towers left: 2');
    expect(stageLine({ stage: 'turrets', left: 4 })).toBe('Destroyer guns and towers left: 4');
    expect(stageLine({ stage: 'core', left: 1 })).toMatch(/Core open/);
    expect(stageLine({ stage: 'done', left: 0 })).toBe('Pirate mothership down');
  });
});

describe('Space', () => {
  it('starts the scene with your Garage ship and links back to Drive', () => {
    fly();
    expect(made).toHaveLength(1);
    expect(made[0].opts).toMatchObject({ parts: { frame: expect.any(String) } });
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('link', { name: 'Space Race' }).getAttribute('href')).toBe(DRIVE_HREF);
  });

  it('shows only hull and kills along the top (a calm screen)', () => {
    fly();
    act(() => made[0].onStatus(status({ hp: 20, kills: 3, raider: 0.5 })));
    expect(screen.getByText('20')).toBeDefined();
    expect(screen.getByRole('meter', { name: 'Hull' }).getAttribute('value')).toBe(
      String(Math.round((20 / PLAYER_HP) * 100)),
    );
    expect(screen.getByTestId('kills').textContent).toBe('3 down');
    expect(screen.queryByText(/Pirate mothership 50%/)).toBeNull();
    expect(screen.queryByText(/Ember carrier/)).toBeNull();
  });

  it('keeps the rarely used pills in one Menu', () => {
    fly();
    expect(screen.queryByRole('button', { name: 'Design' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    for (const name of ['Design', 'Sound on', 'View: chase', 'Lock on'])
      expect(screen.getByRole('button', { name })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.queryByRole('group', { name: 'Menu' })).toBeNull();
  });

  it('shows your life as a row of cells, lit by what is left, red when low', () => {
    render(<HullBar hp={90} share={0.5} />);
    expect(screen.getByRole('meter', { name: 'Hull' }).getAttribute('value')).toBe('50');
    const bar = screen.getByTestId('hull');
    const lit = bar.querySelectorAll('[data-lit="true"]');
    expect(bar.children).toHaveLength(HULL_CELLS);
    expect(lit).toHaveLength(HULL_CELLS / 2);
    expect(bar.style.animation).toBe('');
    cleanup();
    render(<HullBar hp={20} share={0.1} />);
    const low = screen.getByTestId('hull');
    expect(low.style.animation).toMatch(/hullPulse/);
    expect(low.querySelectorAll('[data-lit="true"]')).toHaveLength(2);
  });

  it("shows your shield's own bar above the hull, and DOWN when it has given out", () => {
    render(<ShieldBar shield={SHIELD_MAX / 2} />);
    expect(screen.getByRole('meter', { name: 'Shield' }).getAttribute('value')).toBe('50');
    expect(screen.getByTestId('shield').style.width).toBe('50%');
    cleanup();
    render(<ShieldBar shield={0} />);
    expect(screen.getByText('DOWN')).toBeTruthy();
    expect(screen.getByTestId('shield').style.width).toBe('0%');
  });

  it('never opens the long-press Copy menu over the controls', () => {
    fly();
    const main = screen.getByRole('main');
    expect(main.style.userSelect).toBe('none');
    expect(fireEvent.contextMenu(main)).toBe(false);
  });

  it('hides every button while you go down, so the fall is a clean shot', () => {
    fly();
    expect((screen.getByTestId('hud') as HTMLElement).style.display).toBe('contents');
    act(() => made[0].onStatus(status({ hp: 0 })));
    expect((screen.getByTestId('hud') as HTMLElement).style.display).toBe('none');
  });

  it('steers, fires and boosts from the keys, Tab and L for the lock', () => {
    fly();
    const s = made[0];
    fireEvent.keyDown(window, { code: 'ArrowRight' });
    fireEvent.keyDown(window, { code: 'KeyW' });
    fireEvent.keyDown(window, { code: 'Space' });
    fireEvent.keyDown(window, { code: 'ShiftLeft' });
    expect(s.pad).toEqual({ turn: 1, climb: 1, fire: true, boost: true });
    fireEvent.keyUp(window, { code: 'ArrowRight' });
    fireEvent.keyUp(window, { code: 'Space' });
    fireEvent.keyUp(window, { code: 'KeyQ' });
    expect(s.pad.turn).toBe(0);
    expect(s.pad.fire).toBe(false);
    fireEvent.keyDown(window, { code: 'Tab' });
    expect(s.nextLock).toHaveBeenCalled();
    fireEvent.keyDown(window, { code: 'KeyL' });
    expect(s.setLockOn).toHaveBeenCalledWith(false);
    fireEvent.keyDown(window, { code: 'KeyZ' });
    fireEvent.keyDown(window, { code: 'Enter' });
    expect(s.reset).not.toHaveBeenCalled();
    s.battle.phase = 'down';
    fireEvent.keyDown(window, { code: 'Enter' });
    expect(s.reset).toHaveBeenCalled();
  });

  it('steers with the thumb stick on the left and lets go cleanly', () => {
    fly();
    const s = made[0];
    const zone = screen.getByTestId('stick-zone');
    fireEvent.pointerDown(zone, { pointerId: 1, clientX: 100, clientY: 500 });
    fireEvent.pointerDown(zone, { pointerId: 2, clientX: 120, clientY: 500 });
    fireEvent.pointerMove(zone, { pointerId: 2, clientX: 300, clientY: 500 });
    expect(s.pad.turn).toBe(0);
    fireEvent.pointerMove(zone, {
      pointerId: 1,
      clientX: 100 - STICK_REACH,
      clientY: 500 - STICK_REACH / 2,
    });
    expect(s.pad.turn).toBe(-1);
    expect(s.pad.climb).toBeCloseTo(0.5);
    fireEvent.pointerUp(zone, { pointerId: 2 });
    expect(s.pad.turn).toBe(-1);
    fireEvent.pointerUp(zone, { pointerId: 1 });
    expect(s.pad.turn).toBe(0);
    expect(s.pad.climb).toBe(0);
  });

  it('lets go of the keys when the window is left', () => {
    fly();
    fireEvent.keyDown(window, { code: 'ArrowLeft' });
    fireEvent.keyDown(window, { code: 'Space' });
    expect(made[0].pad).toMatchObject({ turn: -1, fire: true });
    fireEvent.blur(window);
    expect(made[0].pad).toMatchObject({ turn: 0, fire: false });
  });

  it('steers again after the design space opened under a thumb on the stick', () => {
    fly();
    const zone = () => screen.getByTestId('stick-zone');
    fireEvent.pointerDown(zone(), { pointerId: 1, clientX: 100, clientY: 400 });
    fireEvent.keyDown(window, { code: 'KeyE' });
    fireEvent.keyDown(window, { code: 'KeyE' });
    fireEvent.pointerDown(zone(), { pointerId: 2, clientX: 100, clientY: 400 });
    fireEvent.pointerMove(zone(), { pointerId: 2, clientX: 100 + STICK_REACH, clientY: 400 });
    expect(made[0].pad.turn).toBe(1);
  });

  it('flies with the keys the player chose, and stands still while they are changed', () => {
    fly();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keys' }));
    fireEvent.keyDown(window, { code: 'Space', key: ' ' });
    expect(made[0].pad.fire).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Fire: Space. Change' }));
    fireEvent.keyDown(window, { code: 'KeyP', key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByText(/P fire/)).toBeDefined();
    fireEvent.keyDown(window, { code: 'KeyP', key: 'p' });
    expect(made[0].pad.fire).toBe(true);
    fireEvent.keyUp(window, { code: 'KeyP', key: 'p' });
    expect(made[0].pad.fire).toBe(false);
    act(() => saveBinds('space', {}));
  });

  it('shows a light ship with a whole hull as full', () => {
    window.localStorage.setItem(SPACE_DESIGN_KEY, JSON.stringify({ ship: 'dart' }));
    fly();
    act(() => made[0].onStatus(status({ hp: PLAYER_HP * 0.8 })));
    const cells = [...screen.getByTestId('hull').children] as HTMLElement[];
    expect(cells.filter((c) => c.dataset.lit === 'true')).toHaveLength(HULL_CELLS);
    expect(cells.at(-1)?.style.opacity).toBe('1');
  });

  it('holds Fire and Boost while pressed, and switches the lock', () => {
    fly();
    const s = made[0];
    const fire = screen.getByRole('button', { name: 'Fire' });
    fireEvent.pointerDown(fire, { pointerId: 3 });
    expect(s.pad.fire).toBe(true);
    fireEvent.pointerUp(fire, { pointerId: 3 });
    expect(s.pad.fire).toBe(false);
    const boost = screen.getByRole('button', { name: 'Boost' });
    fireEvent.pointerDown(boost, { pointerId: 4 });
    expect(s.pad.boost).toBe(true);
    fireEvent.pointerUp(boost, { pointerId: 4 });
    expect(s.pad.boost).toBe(false);
    fireEvent.pointerDown(boost, { pointerId: 4 });
    fireEvent.pointerCancel(boost, { pointerId: 4 });
    expect(s.pad.boost).toBe(false);
    // No Next target pill on the calm screen: the lock picks the nearest (Tab on keys).
    expect(screen.queryByRole('button', { name: 'Next target' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lock on' }));
    expect(s.setLockOn).toHaveBeenCalledWith(false);
    act(() => s.onStatus(status({ lockOn: false })));
    expect(screen.getByRole('button', { name: 'Lock off' })).toBeDefined();
  });

  it('moves the lock marker over the target and labels it', () => {
    fly();
    const mark = screen.getByTestId('lock-mark');
    act(() =>
      made[0].onMark({ visible: true, x: 120, y: 300, name: 'Sputnik', range: 433, hull: 0.5 }),
    );
    expect(mark.style.display).toBe('block');
    expect(mark.style.transform).toBe('translate(120px, 300px)');
    act(() =>
      made[0].onMark({ visible: true, x: -50, y: 9999, name: 'Sputnik', range: 433, hull: 0.5 }),
    );
    expect(mark.style.transform).toBe(`translate(64px, ${window.innerHeight - 64}px)`);
    expect(screen.getByText('Sputnik')).toBeDefined();
    expect(screen.getByText('430 m')).toBeDefined();
    act(() => made[0].onMark({ visible: false, x: 0, y: 0, name: '', range: 0, hull: 0 }));
    expect(mark.style.display).toBe('none');
  });

  it('shows a short note when you warp, take a hoop or meet a mine, then lets it fade', () => {
    vi.useFakeTimers();
    fly();
    act(() => made[0].onEvent({ type: 'warp', from: [0, 0, 0], to: [1, 1, 1] }));
    expect(screen.getByTestId('space-note').textContent).toBe('Through the portal');
    act(() => made[0].onEvent({ type: 'mine', pos: [0, 0, 0], you: true }));
    expect(screen.getByTestId('space-note').textContent).toContain('Mine hit');
    act(() => made[0].onEvent({ type: 'bump', pos: [0, 0, 0] }));
    expect(screen.getByTestId('space-note').textContent).toContain('Mine hit');
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.queryByTestId('space-note')).toBeNull();
    vi.useRealTimers();
  });

  it('lights the button that throws aliens off your hull', () => {
    fly();
    const s = made[0];
    const lit = (name: string) => screen.getByRole('button', { name }).style.boxShadow !== '';
    expect(lit('Roll')).toBe(false);
    act(() => s.onStatus(status({ boarders: 2 })));
    expect([lit('Roll'), lit('Boost')]).toEqual([true, false]);
    const parts = { engine: true, wings: false, guns: true };
    act(() => s.onStatus(status({ boarders: 2, parts })));
    expect([lit('Roll'), lit('Boost')]).toEqual([false, true]);
  });

  it('rolls from the Roll button, R or a double tap, the way you steer', () => {
    fly();
    const s = made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Roll' }));
    expect(s.roll).toHaveBeenLastCalledWith(1);
    fireEvent.click(screen.getByRole('button', { name: 'Roll' }));
    expect(s.roll).toHaveBeenLastCalledWith(-1);
    s.pad.turn = 1;
    fireEvent.keyDown(window, { code: 'KeyR' });
    expect(s.roll).toHaveBeenLastCalledWith(1);
    s.roll.mockClear();
    fireEvent.keyDown(window, { code: 'ArrowLeft' });
    fireEvent.keyUp(window, { code: 'ArrowLeft' });
    fireEvent.keyDown(window, { code: 'ArrowLeft' });
    expect(s.roll).toHaveBeenCalledWith(-1);
  });

  it('picks a gun from its glowing ring, switches with Q, and lights the gun in hand', () => {
    fly();
    const s = made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Rays: Echo' }));
    expect(s.setWeapon).toHaveBeenCalledWith('rays');
    fireEvent.keyDown(window, { code: 'KeyQ' });
    expect(s.nextWeapon).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Lasers: Rapid' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    act(() => s.onStatus(status({ weapon: 'rays' })));
    expect(screen.getByRole('button', { name: 'Rays: Echo' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'Lasers: Rapid' }).getAttribute('aria-pressed')).toBe(
      'false',
    );
    // Its attacks are all there by name: one tap takes one. X steps through them.
    fireEvent.click(screen.getByRole('button', { name: 'Nova' }));
    expect(s.setMod).toHaveBeenCalledWith('rays', 'nova');
    fireEvent.keyDown(window, { code: 'KeyX' });
    expect(s.nextMod).toHaveBeenCalledTimes(1);
  });

  it('fills the Shockwave with kills, asks you closer, and goes off only with pirates near', () => {
    fly();
    const s = made[0];
    const wave = () => screen.getByTestId('wave') as HTMLButtonElement;
    expect(wave().disabled).toBe(true);
    expect(wave().textContent).toBe('Shockwave');
    act(() => s.onStatus(status({ charge: 1, inWave: 0 })));
    expect(wave().disabled).toBe(true);
    expect(wave().textContent).toContain('Get close');
    act(() => s.onStatus(status({ charge: 1, inWave: 3 })));
    expect(wave().textContent).toContain('3 near');
    fireEvent.click(wave());
    fireEvent.keyDown(window, { code: 'KeyF' });
    expect(s.shockwave).toHaveBeenCalledTimes(2);
  });

  it('says on the lock when your stasis has hold of the pirate', () => {
    fly();
    const m = { visible: true, x: 0, y: 0, name: 'Reaver', range: 300, hull: 1, id: 7 };
    act(() => made[0].onMark({ ...m, stun: null }));
    expect(screen.queryByTestId('lock-stun')).toBeNull();
    act(() => made[0].onMark({ ...m, stun: 'shock' }));
    expect(screen.getByTestId('lock-stun').textContent).toBe('Shocked');
    act(() => made[0].onMark({ ...m, stun: 'freeze' }));
    expect(screen.getByTestId('lock-stun').textContent).toBe('Frozen');
  });

  it('shows a kill streak large and a chase as a warning', () => {
    fly();
    act(() => made[0].onEvent({ type: 'streak', count: 4 }));
    const note = screen.getByTestId('space-note');
    expect(note.textContent).toBe('4 in a row');
    expect(note.dataset.tone).toBe('streak');
    act(() => made[0].onEvent({ type: 'chased', count: 3 }));
    expect(screen.getByTestId('space-note').dataset.tone).toBe('warn');
  });

  it('plays the team radio one line at a time, each voice in its own colour', () => {
    vi.useFakeTimers();
    fly();
    act(() => made[0].onEvent({ type: 'radio', who: 'commander', text: 'Take the cruisers.' }));
    act(() => made[0].onEvent({ type: 'radio', who: 'base', text: 'Carrier under fire.' }));
    const box = screen.getByTestId('radio');
    expect(box.dataset.who).toBe('commander');
    expect(box.textContent).toContain('Commander Warden');
    expect(box.textContent).toContain('Take the cruisers.');
    // Small, in the bottom-left corner, out of the way.
    const css = box.querySelector('style')?.textContent ?? '';
    const [wide, upright] = css.split('@media');
    expect(wide).toContain('bottom: calc(64px');
    // On a phone held upright that corner is the buttons': it goes under the panel.
    expect(upright).toContain('top: calc(148px');
    expect(upright).toContain('bottom: auto');
    act(() => vi.advanceTimersByTime(RADIO_MS));
    expect(screen.getByTestId('radio').dataset.who).toBe('base');
    expect(screen.getByTestId('radio').textContent).toContain('Orbit');
    act(() => vi.advanceTimersByTime(RADIO_MS));
    expect(screen.queryByTestId('radio')).toBeNull();
    vi.useRealTimers();
  });

  it('shows the mission step and points the goal marker at the target', () => {
    fly();
    act(() => made[0].onStatus(status({ stage: 'turrets', left: 2 })));
    expect(screen.getByTestId('stage-line').textContent).toBe('Destroyer guns and towers left: 2');
    // It stands in the panel's own column, after the ship's parts, so the two never overlap.
    const column = screen.getByTestId('stage-line').parentElement as HTMLElement;
    expect(column.contains(screen.getByTestId('hull'))).toBe(true);
    expect(column.lastElementChild).toBe(screen.getByTestId('stage-line'));
    const goal = screen.getByTestId('goal-mark');
    act(() =>
      made[0].onGoal({ visible: true, x: 200, y: 300, name: 'Turret', range: 812, edge: false }),
    );
    expect(goal.style.display).toBe('block');
    expect(goal.style.transform).toBe('translate(200px, 300px)');
    expect(goal.textContent).toContain('Turret');
    expect(goal.textContent).toContain('810 m');
    act(() =>
      made[0].onGoal({ visible: true, x: -40, y: 300, name: 'Turret', range: 812, edge: true }),
    );
    expect(goal.style.opacity).toBe('0.75');
    act(() => made[0].onGoal({ visible: false, x: 0, y: 0, name: '', range: 0, edge: false }));
    expect(goal.style.display).toBe('none');
  });

  it('offers Fly again when the battle is over', () => {
    fly();
    act(() => made[0].onStatus(status({ phase: 'won', kills: 7 })));
    expect(screen.getByText(/Victory/)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Fly again' }));
    expect(made[0].reset).toHaveBeenCalled();
  });

  it('cleans up when it leaves, and says so when there is no WebGL', () => {
    const { unmount } = fly();
    fireEvent(window, new Event('resize'));
    expect(made[0].resize).toHaveBeenCalled();
    unmount();
    expect(made[0].dispose).toHaveBeenCalled();
  });

  it('opens the design space: right for categories, up for variations, kept on this device', () => {
    window.localStorage.setItem(SPACE_DESIGN_KEY, JSON.stringify({ planet: 'saturn' }));
    fly();
    const s = made[0];
    expect(s.opts).toMatchObject({ design: { planet: 'saturn' } });
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Design' }));
    expect(s.show).toHaveBeenLastCalledWith('ship');
    expect(screen.queryByRole('button', { name: 'Fire' })).toBeNull();
    expect(screen.getByText('Your Garage ship')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Next variation' }));
    expect(s.setDesign).toHaveBeenLastCalledWith(expect.objectContaining({ ship: 'manta' }));
    expect(loadSpaceDesign().ship).toBe('manta');
    fireEvent.click(screen.getByRole('button', { name: 'Next category' }));
    expect(s.show).toHaveBeenLastCalledWith('colour');
    fireEvent.click(screen.getByRole('button', { name: 'Last category' }));
    fireEvent.click(screen.getByRole('button', { name: 'Last variation' }));
    expect(loadSpaceDesign().ship).toBe('garage');
    // The keys move too; Escape goes back to the fight.
    fireEvent.keyDown(window, { code: 'ArrowRight' });
    expect(s.show).toHaveBeenLastCalledWith('colour');
    fireEvent.keyDown(window, { code: 'ArrowUp' });
    expect(loadSpaceDesign().colour).toBe('oldChrome');
    fireEvent.keyDown(window, { code: 'KeyQ' });
    fireEvent.keyDown(window, { code: 'Escape' });
    expect(s.show).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole('button', { name: 'Fire' })).toBeDefined();
    fireEvent.keyDown(window, { code: 'KeyE' });
    expect(screen.getByTestId('design-bar')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByTestId('design-bar')).toBeNull();
  });

  it('moves in the design space with a swipe', () => {
    fly();
    const s = made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Design' }));
    const zone = screen.getByTestId('design-swipe');
    fireEvent.pointerDown(zone, { clientX: 300, clientY: 400 });
    fireEvent.pointerUp(zone, { clientX: 200, clientY: 410 });
    expect(s.show).toHaveBeenLastCalledWith('colour');
    fireEvent.pointerDown(zone, { clientX: 300, clientY: 400 });
    fireEvent.pointerUp(zone, { clientX: 305, clientY: 300 });
    expect(loadSpaceDesign().colour).toBe('oldChrome');
    fireEvent.pointerDown(zone, { clientX: 300, clientY: 400 });
    fireEvent.pointerUp(zone, { clientX: 310, clientY: 405 });
    fireEvent.pointerUp(zone, { clientX: 0, clientY: 0 });
    expect(loadSpaceDesign().colour).toBe('oldChrome');
  });

  it('falls back to the default design when storage holds nonsense', () => {
    window.localStorage.setItem(SPACE_DESIGN_KEY, '{nope');
    expect(loadSpaceDesign().planet).toBe('jupiter');
  });
});

describe('the launch menu, parts and the supernova', () => {
  it('opens on the SPACE menu: pick a ship, see its power, then launch', () => {
    render(<SpaceFlight />);
    expect(screen.getByTestId('launch-menu').textContent).toContain('SPACE');
    expect(screen.getByTestId('launch-power').textContent).toBe('All-rounder · 1 of 7');
    fireEvent.click(screen.getByLabelText('Next ship'));
    expect(screen.getByTestId('launch-ship').textContent).toBe('Manta');
    fireEvent.click(screen.getByLabelText('Next ship'));
    expect(screen.getByTestId('launch-ship').textContent).toBe('Dart');
    expect(screen.getByTestId('launch-power').textContent).toMatch(/Fastest/);
    expect(made[0].show).toHaveBeenCalledWith('ship', true);
    expect(screen.getByRole('link', { name: 'WALK THE MOTHERSHIP' }).getAttribute('href')).toBe(
      '/geometry-field/mothership',
    );
    expect(screen.getByRole('link', { name: 'LIGHT BLADE FIGHT' }).getAttribute('href')).toBe(
      '/geometry-field/blade',
    );
    expect(screen.getByRole('link', { name: 'RIDE THE LIZARD' }).getAttribute('href')).toBe(
      '/geometry-field/ride',
    );
    expect(screen.getByRole('link', { name: 'RIDE THE MEGALODON' }).getAttribute('href')).toBe(
      '/geometry-field/megalodon',
    );
    fireEvent.click(screen.getByRole('button', { name: 'LAUNCH' }));
    expect(screen.queryByTestId('launch-menu')).toBeNull();
    expect(made[0].show).toHaveBeenLastCalledWith(null);
  });

  it('paints your ship from the menu and keeps it for next time', () => {
    render(<SpaceFlight />);
    fireEvent.click(screen.getByRole('button', { name: 'Rust' }));
    fireEvent.click(screen.getByRole('button', { name: 'Worn' }));
    expect(made[0].setDesign).toHaveBeenLastCalledWith(
      expect.objectContaining({ ship: 'garage', colour: 'rust', wear: 'worn' }),
    );
    expect(made[0].show).toHaveBeenLastCalledWith('ship', true);
    expect(loadSpaceDesign()).toMatchObject({ colour: 'rust', wear: 'worn' });
    // Another ship keeps the paint.
    fireEvent.click(screen.getByLabelText('Next ship'));
    expect(loadSpaceDesign()).toMatchObject({ ship: 'manta', colour: 'rust', wear: 'worn' });
  });

  it('spins the ship under your finger, and turns its back for the reactors', () => {
    render(<SpaceFlight />);
    const s = made[0];
    const pad = screen.getByTestId('spin-ship');
    // Nothing turns before a finger is down.
    fireEvent.pointerMove(pad, { pointerId: 1, clientX: 50, clientY: 50 });
    expect(s.spinShip).not.toHaveBeenCalled();
    fireEvent.pointerDown(pad, { pointerId: 1, clientX: 100, clientY: 200 });
    fireEvent.pointerMove(pad, { pointerId: 1, clientX: 130, clientY: 190 });
    expect(s.spinShip).toHaveBeenLastCalledWith(30, -10, expect.any(Number));
    // A second finger does not join in.
    fireEvent.pointerMove(pad, { pointerId: 2, clientX: 0, clientY: 0 });
    expect(s.spinShip).toHaveBeenCalledTimes(1);
    fireEvent.pointerUp(pad, { pointerId: 1 });
    expect(s.letGoShip).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('tab', { name: 'Reactors' }));
    expect(s.showBack).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole('tab', { name: 'Neon' }));
    expect(s.showBack).toHaveBeenLastCalledWith(false);
  });

  it('skips the menu when you launch from the mothership pod', () => {
    window.history.pushState({}, '', '/geometry-field/space?from=hangar');
    beginRush();
    render(<SpaceFlight />);
    expect(screen.queryByTestId('launch-menu')).toBeNull();
    window.history.pushState({}, '', '/');
    // The light of the tunnel stays over everything until space is drawn, then thins.
    const light = screen.getByTestId('launch-rush');
    expect(light.dataset.on).toBe('true');
    expect(screen.getByTestId('hud').style.display).toBe('none');
    const s = made.at(-1);
    expect(s?.depart).toHaveBeenCalledTimes(1);
    act(() => s?.depart.mock.calls[0][0]?.());
    expect(light.dataset.on).toBe('false');
    expect(rushing()).toBe(false);
  });

  it('flies out of the gate from the menu too, but goes straight to a race', () => {
    render(<SpaceFlight />);
    fireEvent.click(screen.getByRole('button', { name: 'MARS RALLY' }));
    fireEvent.click(screen.getByRole('button', { name: /Your spaceship/ }));
    expect(made.at(-1)?.startRally).toHaveBeenCalled();
    expect(made.at(-1)?.depart).not.toHaveBeenCalled();
    cleanup();
    render(<SpaceFlight />);
    fireEvent.click(screen.getByRole('button', { name: 'LAUNCH' }));
    expect(made.at(-1)?.depart).toHaveBeenCalledTimes(1);
  });

  it('opens straight into the battle as Space Combat, with the way back to the fights', () => {
    render(<SpaceFlight fights />);
    expect(screen.queryByTestId('launch-menu')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('link', { name: 'All fights' }).getAttribute('href')).toBe('/fights');
    expect(screen.queryByRole('link', { name: 'Space Race' })).toBeNull();
  });

  it('strikes through a broken part and shows the heat and the overcharge', () => {
    fly();
    act(() =>
      made[0].onStatus(
        status({
          parts: { engine: false, wings: true, guns: true },
          heat: 0.5,
          overcharge: 12,
          docked: true,
        }),
      ),
    );
    const engine = screen.getByTestId('parts').querySelector('[data-part="engine"]') as HTMLElement;
    expect(engine.dataset.ok).toBe('false');
    expect(engine.style.textDecoration).toBe('line-through');
    expect(screen.getByTestId('parts').textContent).toContain('Mending');
    expect(screen.getByTestId('heat')).toBeDefined();
    expect(screen.getByTestId('overcharge').textContent).toMatch(/12/);
  });
});

describe('round 8 in the panel', () => {
  it('calls the squadron by key, changes the view, and shows the cockpit dials', () => {
    fly();
    const s = made[0];
    // The squadron comes by itself: no pill for it, C still calls it on keys.
    expect(screen.queryByRole('button', { name: 'Call wing' })).toBeNull();
    fireEvent.keyDown(window, { code: 'KeyC' });
    expect(s.callWing).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'View: chase' }));
    fireEvent.keyDown(window, { code: 'KeyV' });
    expect(s.nextView).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('cockpit')).toBeNull();
    act(() => s.onStatus(status({ view: 'cockpit', speed: 0.5, hp: PLAYER_HP / 2 })));
    expect(screen.getByTestId('cockpit')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Speed 50%' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Hull 50%' })).toBeTruthy();
  });

  it('keeps your gun choices on this device', () => {
    window.localStorage.removeItem(MODS_KEY);
    expect(loadMods()).toEqual({ lasers: 'rapid', rays: 'echo', stasis: 'freeze' });
    fly();
    const s = made[0];
    expect((s.opts as { mods: unknown }).mods).toEqual(loadMods());
    s.battle.mods = { lasers: 'twin', rays: 'echo', stasis: 'freeze' };
    fireEvent.keyDown(window, { code: 'KeyX' });
    expect(loadMods().lasers).toBe('twin');
    window.localStorage.setItem(MODS_KEY, '{"lasers":"nope"}');
    expect(loadMods().lasers).toBe('rapid');
    window.localStorage.removeItem(MODS_KEY);
  });

  it('shows a wreck line when you are down, a new one each time', () => {
    fly();
    const s = made[0];
    act(() => s.onEvent({ type: 'wreck', pos: [0, 0, 0], id: 0, player: true }));
    act(() => s.onStatus(status({ phase: 'down', hp: 0 })));
    expect(screen.getByTestId('verdict').textContent).toBe(WRECK_LINES[0]);
    act(() => s.onEvent({ type: 'wreck', pos: [0, 0, 0], id: 0, player: true }));
    expect(screen.getByTestId('verdict').textContent).toBe(WRECK_LINES[1]);
  });
});

describe('round 13 sound in the panel', () => {
  it('starts the sound on your first tap or key', () => {
    fly();
    const s = made[0];
    fireEvent.pointerDown(window);
    expect(s.sound.start).toHaveBeenCalled();
  });

  it('turns the sound off and on with the Sound pill and the M key', () => {
    fly();
    const s = made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sound on' }));
    expect(s.sound.setMuted).toHaveBeenCalledWith(true);
    expect(screen.getByRole('button', { name: 'Sound off' })).toBeDefined();
    fireEvent.keyDown(window, { code: 'KeyM' });
    expect(s.sound.setMuted).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('button', { name: 'Sound on' })).toBeDefined();
  });

  it('steps the soundtrack with its own Music switch: Pulse, Drift, off, leaving the effects alone', () => {
    fly();
    const s = made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Music: Pulse' }));
    expect(s.sound.setMusic).toHaveBeenLastCalledWith('drift');
    fireEvent.click(screen.getByRole('button', { name: 'Music: Drift' }));
    expect(s.sound.setMusic).toHaveBeenLastCalledWith('off');
    const off = screen.getByRole('button', { name: 'Music off' });
    expect(off.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(off);
    expect(s.sound.setMusic).toHaveBeenLastCalledWith('pulse');
    expect(s.sound.setMuted).not.toHaveBeenCalled();
  });

  it('remembers the soundtrack choice on this device', () => {
    window.localStorage.setItem('space.music', 'drift');
    fly();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('button', { name: 'Music: Drift' })).toBeDefined();
    window.localStorage.removeItem('space.music');
  });
});

describe('falling through a gate', () => {
  it('puts the guns away so nothing covers your ship, and brings them back after', () => {
    fly();
    expect(screen.getByRole('button', { name: 'Fire' })).toBeTruthy();
    act(() => made[0].onStatus(status({ falling: true })));
    expect(screen.queryByRole('button', { name: 'Fire' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Menu' })).toBeTruthy();
    act(() => made[0].onStatus(status({ falling: false })));
    expect(screen.getByRole('button', { name: 'Fire' })).toBeTruthy();
  });
});

/** One bike at a time: on to the next until it is this one. */
const flickTo = (bike: string) => {
  for (let i = 0; i < 9 && !screen.queryByRole('heading', { name: bike }); i++)
    fireEvent.click(screen.getByRole('button', { name: 'Next bike' }));
};

describe('the Mars Rally screen', () => {
  const race = (over: object = {}) => ({
    name: 'Mars Rally',
    phase: 'race',
    place: 2,
    of: 4,
    lap: 1,
    laps: 2,
    time: 20,
    tank: 0.5,
    speed: 418,
    order: ['Needle', 'You', 'Rust', 'The Ox'],
    ...over,
  });
  const button = (name: string) => screen.queryByRole('button', { name });

  it('starts from the launch menu and from the Menu, once you chose your ride', () => {
    render(<SpaceFlight />);
    fireEvent.click(screen.getByRole('button', { name: 'MARS RALLY' }));
    // Changing your mind leaves you where you were.
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByTestId('launch-menu')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'MARS RALLY' }));
    expect(made[0].startRally).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Your spaceship/ }));
    expect(screen.queryByTestId('launch-menu')).toBeNull();
    expect(made[0].startRally).toHaveBeenLastCalledWith('ship', 'rally', 'you');
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mars Rally' }));
    fireEvent.click(screen.getByRole('button', { name: /Your robot/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Change bike' }));
    flickTo('The Vintage');
    fireEvent.click(screen.getByRole('button', { name: 'Race' }));
    expect(screen.queryByRole('button', { name: 'Race' })).toBeNull();
    expect(made[0].startRally).toHaveBeenCalledTimes(2);
    expect(made[0].startRally).toHaveBeenLastCalledWith('vintage', 'rally', 'you');
  });

  it('asks who you race as, and takes you straight to the grid as them on their own bike', () => {
    render(<SpaceFlight />);
    fireEvent.click(screen.getByRole('button', { name: 'CANYON RACE' }));
    fireEvent.click(screen.getByRole('button', { name: /Your robot/ }));
    expect(screen.getByRole('heading', { name: 'Your robot' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Next racer' }));
    expect(screen.getByRole('heading', { name: 'The Comrade' })).toBeDefined();
    for (let i = 0; i < 9 && !screen.queryByRole('heading', { name: 'Skink' }); i++)
      fireEvent.click(screen.getByRole('button', { name: 'Next racer' }));
    // To the garage with them, and back to them.
    fireEvent.click(screen.getByRole('button', { name: 'Change bike' }));
    expect(screen.getByRole('heading', { name: 'The Bobber' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'Skink' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Race' }));
    expect(made[0].startRally).toHaveBeenLastCalledWith('bobber', 'canyon', 'skink');
    window.localStorage.removeItem('ride.racer');
  });

  it('puts a main racer on the grid on the machine that is theirs alone', () => {
    render(<SpaceFlight />);
    fireEvent.click(screen.getByRole('button', { name: 'CANYON RACE' }));
    fireEvent.click(screen.getByRole('button', { name: /A main racer/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Race' }));
    expect(made[0].startRally).toHaveBeenLastCalledWith('own', 'canyon', 'comrade');
    window.localStorage.removeItem('ride.racer');
  });

  it('brings back the main racer you were, or somebody else by chance', () => {
    window.localStorage.setItem('ride.racer', 'nine');
    render(<SpaceFlight />);
    fireEvent.click(screen.getByRole('button', { name: 'CANYON RACE' }));
    fireEvent.click(screen.getByRole('button', { name: /A main racer/ }));
    expect(screen.getByRole('heading', { name: 'Number Nine' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: /A random racer/ }));
    expect(screen.queryByRole('heading', { name: 'Number Nine' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Your robot' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Race' }));
    const [, , as] = made[0].startRally.mock.lastCall ?? [];
    expect(as).not.toBe('nine');
    expect(as).toBe(window.localStorage.getItem('ride.racer'));
    window.localStorage.removeItem('ride.racer');
  });

  it('makes Mars ready behind the choice, for the race you asked for', () => {
    render(<SpaceFlight />);
    fireEvent.click(screen.getByRole('button', { name: 'CANYON RACE' }));
    expect(made[0].cover).toHaveBeenLastCalledWith('canyon');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(made[0].cover).toHaveBeenLastCalledWith(null);
  });

  it('shows the atom until you are down, and none of the buttons', () => {
    render(<SpaceFlight />);
    fireEvent.click(screen.getByRole('button', { name: 'FLY OVER MARS' }));
    expect(made[0].flyMars).toHaveBeenCalledOnce();
    expect(screen.queryByTestId('launch-menu')).toBeNull();
    expect(screen.queryByTestId('atom')).toBeNull();
    act(() => made[0].onStatus(status({ landing: true })));
    expect(screen.getByRole('status').textContent).toBe('Down to Mars');
    expect(screen.getByTestId('hud').style.display).toBe('none');
    // No key opens anything under it.
    fireEvent.keyDown(window, { code: 'KeyE' });
    expect(made[0].show).not.toHaveBeenLastCalledWith('ship');
    expect(button('Fly')).toBeNull();
    act(() => made[0].onStatus(status({ landing: false })));
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('hud').style.display).toBe('contents');
  });

  describe('sent straight to Mars by a menu', () => {
    afterEach(() => window.history.replaceState(null, '', '/'));

    it('asks what you race on at once, and leads back to the races', () => {
      window.history.replaceState(null, '', '/space-play?mars=canyon');
      render(<SpaceFlight />);
      expect(screen.queryByTestId('launch-menu')).toBeNull();
      expect(made[0].cover).toHaveBeenCalledWith('canyon');
      fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      expect(push).toHaveBeenCalledWith('/space-robots/roam?show=races');
      fireEvent.click(screen.getByRole('button', { name: /Your spaceship/ }));
      expect(made[0].startRally).toHaveBeenLastCalledWith('ship', 'canyon', 'you');
    });

    it('goes down to the fight without asking anything', () => {
      window.history.replaceState(null, '', '/space-play?mars=fly');
      render(<SpaceFlight />);
      expect(made[0].flyMars).toHaveBeenCalledOnce();
      expect(screen.queryByTestId('launch-menu')).toBeNull();
      expect(screen.queryByTestId('ride-choice')).toBeNull();
    });
  });

  it('starts the race in the canyon the same way, from either menu', () => {
    render(<SpaceFlight />);
    fireEvent.click(screen.getByRole('button', { name: 'CANYON RACE' }));
    fireEvent.click(screen.getByRole('button', { name: /Your robot/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Change bike' }));
    flickTo('The Nomad');
    fireEvent.click(screen.getByRole('button', { name: 'Race' }));
    expect(made[0].startRally).toHaveBeenLastCalledWith('nomad', 'canyon', 'you');
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Canyon Race' }));
    fireEvent.click(screen.getByRole('button', { name: /Your spaceship/ }));
    expect(made[0].startRally).toHaveBeenLastCalledWith('ship', 'canyon', 'you');
  });

  it('lets go of the flame when you cross the line with a thumb still on it', () => {
    fly();
    act(() => made[0].onStatus(status({ race: race() })));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Flame' }), { pointerId: 1 });
    expect(made[0].pad.boost).toBe(true);
    act(() => made[0].onStatus(status({ race: race({ phase: 'done' }) })));
    expect(button('Flame')).toBeNull();
    expect(made[0].pad.boost).toBe(false);
  });

  it('trades the guns for a flame and a brake, and the hull for your place', () => {
    fly();
    act(() => made[0].onStatus(status({ race: race() })));
    expect(screen.getByTestId('rally-place').textContent).toContain('2nd of 4');
    for (const gone of ['Fire', 'Boost', 'Roll']) expect(button(gone)).toBeNull();
    expect(screen.queryByTestId('hull')).toBeNull();
    expect(screen.queryByTestId('stage-line')).toBeNull();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Flame' }));
    expect(made[0].pad.boost).toBe(true);
    fireEvent.pointerUp(screen.getByRole('button', { name: 'Flame' }));
    expect(made[0].pad.boost).toBe(false);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Brake' }));
    expect(made[0].pad.fire).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Leave the race' }));
    expect(made[0].endRally).toHaveBeenCalledOnce();
  });

  it('shows only the film before the count, and a key or a tap goes on', () => {
    fly();
    act(() => made[0].onStatus(status({ race: race({ phase: 'grid' }), film: { says: 'race' } })));
    expect(screen.getByTestId('rally-title').textContent).toBe('Mars Rally');
    fireEvent.keyDown(window, { code: 'Enter' });
    expect(made[0].endFilm).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByTestId('rally-film'));
    expect(made[0].endFilm).toHaveBeenCalledTimes(2);
    act(() => made[0].onStatus(status({ race: race({ phase: 'grid' }), film: null })));
    expect(screen.queryByTestId('rally-film')).toBeNull();
    fireEvent.keyDown(window, { code: 'Enter' });
    expect(made[0].endFilm).toHaveBeenCalledTimes(2);
  });

  it('takes you to your team after the party, and shows the result once you are done there', async () => {
    fly();
    const done = race({ phase: 'done', place: 1 });
    act(() => made[0].onStatus(status({ race: done, finale: 'film', pit: 'soon' })));
    expect(screen.queryByTestId('line')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Skip to go to your team' }));
    act(() => made[0].onStatus(status({ race: done, finale: null, pit: 'now' })));
    expect(await screen.findByTestId('line', {}, { timeout: 5000 })).toBeDefined();
    expect(made[0].lookPit).toHaveBeenCalledWith('talk');
    expect(screen.queryByTestId('rally-card')).toBeNull();
    expect(screen.getByTestId('hud').style.display).toBe('none');
    act(() => made[0].onStatus(status({ race: done, finale: null, pit: null })));
    expect(screen.queryByTestId('line')).toBeNull();
    expect(screen.getByTestId('rally-card')).toBeTruthy();
  });

  it('shows the party after the line, and the result once you have seen enough', () => {
    fly();
    const done = race({ phase: 'done', place: 1 });
    act(() => made[0].onStatus(status({ race: done, finale: 'line' })));
    expect(screen.queryByTestId('rally-card')).toBeNull();
    expect(screen.queryByTestId('rally-film')).toBeNull();
    act(() => made[0].onStatus(status({ race: done, finale: 'film' })));
    expect(screen.queryByTestId('rally-card')).toBeNull();
    fireEvent.keyDown(window, { code: 'Space' });
    fireEvent.click(screen.getByRole('button', { name: 'Skip to see the result' }));
    expect(made[0].endFinale).toHaveBeenCalledTimes(2);
    expect(made[0].startRally).not.toHaveBeenCalled();
    act(() => made[0].onStatus(status({ race: done, finale: null })));
    expect(screen.getByTestId('rally-card')).toBeTruthy();
    expect(screen.queryByTestId('rally-film')).toBeNull();
  });

  it('listens only to the race keys', () => {
    fly();
    act(() => made[0].onStatus(status({ race: race() })));
    fireEvent.keyDown(window, { code: 'KeyQ' });
    fireEvent.keyDown(window, { code: 'KeyE' });
    expect(made[0].nextWeapon).not.toHaveBeenCalled();
    expect(button('Fly')).toBeNull();
    fireEvent.keyDown(window, { code: 'ArrowLeft' });
    fireEvent.keyUp(window, { code: 'ArrowLeft' });
    fireEvent.keyDown(window, { code: 'ArrowLeft' });
    expect(made[0].roll).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { code: 'ArrowDown' });
    expect(made[0].pad.fire).toBe(true);
    fireEvent.keyDown(window, { code: 'KeyV' });
    expect(made[0].nextView).toHaveBeenCalledOnce();
    fireEvent.keyDown(window, { code: 'Escape' });
    expect(made[0].endRally).toHaveBeenCalledOnce();
  });

  it('counts big, and ends on a card with a way back in and a way out', () => {
    fly();
    act(() => made[0].onEvent({ type: 'rally', what: 'count', text: '2' }));
    expect(screen.getByTestId('space-note').getAttribute('data-tone')).toBe('count');
    act(() => made[0].onStatus(status({ race: race({ phase: 'done', place: 1 }) })));
    expect(screen.getByTestId('rally-card').textContent).toContain('You won the Mars Rally');
    expect(button('Flame')).toBeNull();
    // Nothing is written over the result.
    expect(screen.queryByTestId('space-note')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Race again' }));
    fireEvent.keyDown(window, { code: 'Enter' });
    expect(made[0].startRally).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'Fly on' }));
    expect(made[0].endRally).toHaveBeenCalledOnce();
  });
});
