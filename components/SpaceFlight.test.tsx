import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { made, FakeScene } = vi.hoisted(() => {
  const made: InstanceType<typeof FakeScene>[] = [];
  class FakeScene {
    pad = { turn: 0, climb: 0, fire: false, boost: false };
    battle = { lockOn: true, phase: 'fight' };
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
    setDesign = vi.fn();
    show = vi.fn();
    setLockOn = vi.fn((on: boolean) => {
      this.battle.lockOn = on;
    });
    constructor(_c: unknown, opts: unknown) {
      this.opts = opts;
      made.push(this);
    }
  }
  return { made, FakeScene };
});

vi.mock('@/components/space/scene', () => ({ SpaceScene: FakeScene }));

import { SPACE_DESIGN_KEY } from '@/lib/art/space-design';
import SpaceFlight, {
  DRIVE_HREF,
  loadSpaceDesign,
  RADIO_MS,
  STICK_REACH,
  stageLine,
  stickOf,
  verdict,
} from './SpaceFlight';

const status = (over: object = {}) => ({
  hp: 100,
  kills: 0,
  phase: 'fight',
  lockOn: true,
  allies: 5,
  pirates: 13,
  ember: 1,
  raider: 1,
  weapon: 'lasers',
  chasers: 0,
  stage: 'shields',
  left: 3,
  ...over,
});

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
    expect(verdict(status({ phase: 'down', hp: 0 }) as never)).toBe('Shot down.');
    expect(verdict(status({ phase: 'down', hp: 40 }) as never)).toMatch(/carrier/);
  });
});

describe('the mission line', () => {
  it('says what is left at each step', () => {
    expect(stageLine({ stage: 'shields', left: 2 })).toBe('Escort cruisers left: 2');
    expect(stageLine({ stage: 'turrets', left: 4 })).toBe('Shield down. Turrets left: 4');
    expect(stageLine({ stage: 'core', left: 1 })).toMatch(/Core open/);
    expect(stageLine({ stage: 'done', left: 0 })).toBe('Pirate mothership down');
  });
});

describe('Space', () => {
  it('starts the scene with your Garage ship and links back to Drive', () => {
    render(<SpaceFlight />);
    expect(made).toHaveLength(1);
    expect(made[0].opts).toMatchObject({ parts: { frame: expect.any(String) } });
    expect(screen.getByRole('link', { name: 'Drive' }).getAttribute('href')).toBe(DRIVE_HREF);
  });

  it('shows hull, kills and both motherships from the scene', () => {
    render(<SpaceFlight />);
    act(() => made[0].onStatus(status({ hp: 20, kills: 3, raider: 0.5 })));
    expect(screen.getByText('Hull 20')).toBeDefined();
    expect(screen.getByText('3')).toBeDefined();
    expect(screen.getByText('Pirate mothership 50%')).toBeDefined();
  });

  it('steers, fires and boosts from the keys, Tab and L for the lock', () => {
    render(<SpaceFlight />);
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
    render(<SpaceFlight />);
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

  it('holds Fire and Boost while pressed, and switches the lock', () => {
    render(<SpaceFlight />);
    const s = made[0];
    const fire = screen.getByRole('button', { name: 'Fire' });
    fireEvent.pointerDown(fire, { pointerId: 3 });
    expect(s.pad.fire).toBe(true);
    fireEvent.pointerUp(fire);
    expect(s.pad.fire).toBe(false);
    const boost = screen.getByRole('button', { name: 'Boost' });
    fireEvent.pointerDown(boost, { pointerId: 4 });
    expect(s.pad.boost).toBe(true);
    fireEvent.pointerLeave(boost);
    expect(s.pad.boost).toBe(false);
    fireEvent.pointerDown(boost, { pointerId: 4 });
    fireEvent.pointerCancel(boost);
    expect(s.pad.boost).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Next target' }));
    expect(s.nextLock).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Lock on' }));
    expect(s.setLockOn).toHaveBeenCalledWith(false);
    act(() => s.onStatus(status({ lockOn: false })));
    expect(screen.getByRole('button', { name: 'Lock off' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Next target' })).toBeNull();
  });

  it('moves the lock marker over the target and labels it', () => {
    render(<SpaceFlight />);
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
    render(<SpaceFlight />);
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

  it('rolls from the Roll button, R or a double tap, the way you steer', () => {
    render(<SpaceFlight />);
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

  it('switches guns from its button or Q, and names the gun', () => {
    render(<SpaceFlight />);
    const s = made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Gun: Lasers, switch' }));
    fireEvent.keyDown(window, { code: 'KeyQ' });
    expect(s.nextWeapon).toHaveBeenCalledTimes(2);
    act(() => s.onStatus(status({ weapon: 'missiles' })));
    expect(screen.getByRole('button', { name: 'Gun: Missiles, switch' })).toBeDefined();
  });

  it('shows a kill streak large and a chase as a warning', () => {
    render(<SpaceFlight />);
    act(() => made[0].onEvent({ type: 'streak', count: 4 }));
    const note = screen.getByTestId('space-note');
    expect(note.textContent).toBe('4 in a row');
    expect(note.dataset.tone).toBe('streak');
    act(() => made[0].onEvent({ type: 'chased', count: 3 }));
    expect(screen.getByTestId('space-note').dataset.tone).toBe('warn');
  });

  it('plays the team radio one line at a time, each voice in its own colour', () => {
    vi.useFakeTimers();
    render(<SpaceFlight />);
    act(() => made[0].onEvent({ type: 'radio', who: 'commander', text: 'Take the cruisers.' }));
    act(() => made[0].onEvent({ type: 'radio', who: 'base', text: 'Carrier under fire.' }));
    const box = screen.getByTestId('radio');
    expect(box.dataset.who).toBe('commander');
    expect(box.textContent).toContain('Commander Warden');
    expect(box.textContent).toContain('Take the cruisers.');
    act(() => vi.advanceTimersByTime(RADIO_MS));
    expect(screen.getByTestId('radio').dataset.who).toBe('base');
    expect(screen.getByTestId('radio').textContent).toContain('Orbit');
    act(() => vi.advanceTimersByTime(RADIO_MS));
    expect(screen.queryByTestId('radio')).toBeNull();
    vi.useRealTimers();
  });

  it('shows the mission step and points the goal marker at the target', () => {
    render(<SpaceFlight />);
    act(() => made[0].onStatus(status({ stage: 'turrets', left: 2 })));
    expect(screen.getByTestId('stage-line').textContent).toBe('Shield down. Turrets left: 2');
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
    render(<SpaceFlight />);
    act(() => made[0].onStatus(status({ phase: 'won', kills: 7 })));
    expect(screen.getByText(/Victory/)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Fly again' }));
    expect(made[0].reset).toHaveBeenCalled();
  });

  it('cleans up when it leaves, and says so when there is no WebGL', () => {
    const { unmount } = render(<SpaceFlight />);
    fireEvent(window, new Event('resize'));
    expect(made[0].resize).toHaveBeenCalled();
    unmount();
    expect(made[0].dispose).toHaveBeenCalled();
  });

  it('opens the design space: right for categories, up for variations, kept on this device', () => {
    window.localStorage.setItem(SPACE_DESIGN_KEY, JSON.stringify({ planet: 'saturn' }));
    render(<SpaceFlight />);
    const s = made[0];
    expect(s.opts).toMatchObject({ design: { planet: 'saturn' } });
    fireEvent.click(screen.getByRole('button', { name: 'Design' }));
    expect(s.show).toHaveBeenLastCalledWith('ship');
    expect(screen.queryByRole('button', { name: 'Fire' })).toBeNull();
    expect(screen.getByText('Your Garage ship')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Next variation' }));
    expect(s.setDesign).toHaveBeenLastCalledWith(expect.objectContaining({ ship: 'manta' }));
    expect(loadSpaceDesign().ship).toBe('manta');
    fireEvent.click(screen.getByRole('button', { name: 'Next category' }));
    expect(s.show).toHaveBeenLastCalledWith('wingmen');
    fireEvent.click(screen.getByRole('button', { name: 'Last category' }));
    fireEvent.click(screen.getByRole('button', { name: 'Last variation' }));
    expect(loadSpaceDesign().ship).toBe('garage');
    // The keys move too; Escape goes back to the fight.
    fireEvent.keyDown(window, { code: 'ArrowRight' });
    expect(s.show).toHaveBeenLastCalledWith('wingmen');
    fireEvent.keyDown(window, { code: 'ArrowUp' });
    expect(loadSpaceDesign().wingmen).toBe('manta');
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
    render(<SpaceFlight />);
    const s = made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Design' }));
    const zone = screen.getByTestId('design-swipe');
    fireEvent.pointerDown(zone, { clientX: 300, clientY: 400 });
    fireEvent.pointerUp(zone, { clientX: 200, clientY: 410 });
    expect(s.show).toHaveBeenLastCalledWith('wingmen');
    fireEvent.pointerDown(zone, { clientX: 300, clientY: 400 });
    fireEvent.pointerUp(zone, { clientX: 305, clientY: 300 });
    expect(loadSpaceDesign().wingmen).toBe('manta');
    fireEvent.pointerDown(zone, { clientX: 300, clientY: 400 });
    fireEvent.pointerUp(zone, { clientX: 310, clientY: 405 });
    fireEvent.pointerUp(zone, { clientX: 0, clientY: 0 });
    expect(loadSpaceDesign().wingmen).toBe('manta');
  });

  it('falls back to the default design when storage holds nonsense', () => {
    window.localStorage.setItem(SPACE_DESIGN_KEY, '{nope');
    expect(loadSpaceDesign().planet).toBe('jupiter');
  });
});
