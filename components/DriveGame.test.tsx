import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Scene } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

// The engine needs WebGL; the shell only has to drive it.
const engine = {
  setControls: vi.fn(),
  setWorld: vi.fn(),
  setDesign: vi.fn(),
  setPreview: vi.fn(),
  reset: vi.fn(),
  startIntro: vi.fn(),
  skipIntro: vi.fn(),
  launch: vi.fn(),
  resize: vi.fn(),
  start: vi.fn(),
  dispose: vi.fn(),
  setAutopilot: vi.fn(),
  fireAttack: vi.fn(),
  move: vi.fn(),
  setPowers: vi.fn(),
  firePower: vi.fn(),
  switchSchool: vi.fn(),
  toggleMirror: vi.fn(() => false),
  setTitleShot: vi.fn(),
  stop: vi.fn(),
  where: vi.fn(() => null),
  stage3d: new Scene(),
};
let hud: ((h: unknown) => void) | undefined;
let intro: ((s: unknown) => void) | undefined;
let finish: ((r: unknown) => void) | undefined;
let cross: ((to: string) => void) | undefined;
// A class (not an arrow), since the shell constructs it with `new`.
vi.mock('@/components/drive/engine', () => ({
  DriveEngine: class {
    constructor(
      _c: unknown,
      o: {
        onHud?: (h: unknown) => void;
        onIntro?: (s: unknown) => void;
        onFinish?: (r: unknown) => void;
        onCross?: (to: string) => void;
      },
    ) {
      finish = o.onFinish;
      cross = o.onCross;
      hud = o.onHud;
      intro = o.onIntro;
      // biome-ignore lint/correctness/noConstructorReturn: hands the shared mock to the shell.
      return engine;
    }
  },
}));

// The Garage's turntable needs WebGL too; the menu only has to drive it.
const garage = {
  setRide: vi.fn(),
  setRev: vi.fn(),
  resize: vi.fn(),
  start: vi.fn(),
  dispose: vi.fn(),
  pointerDown: vi.fn(),
  pointerMove: vi.fn(),
  pointerUp: vi.fn(),
  wheel: vi.fn(),
};
const garageArgs = vi.fn();
vi.mock('@/components/garage/scene', () => ({
  GarageScene: class {
    constructor(...args: unknown[]) {
      garageArgs(...args);
      // biome-ignore lint/correctness/noConstructorReturn: hands the shared mock to the menu.
      return garage;
    }
  },
}));

import { MENU_TAB_KEY } from '@/components/drive/DriveMenu';
import { DESIGN_KEY } from '@/lib/art/drive-design';
import { gainXp, POWERS_KEY, START_LOADOUT } from '@/lib/art/ship-powers';
import { driveSound } from '@/lib/audio/drive-sound';
import { SOUND_KEY } from '@/lib/audio/drive-sound-map';
import { FakeAudioContext } from '@/lib/audio/fake-audio-context';
import DriveGame, { BACK_HREF, LAST_TRACK_KEY } from './DriveGame';

/** Opens the game and leaves the track ring by racing on the track it shows. */
/** Opens the game past its title, onto the track ring. */
function open() {
  render(<DriveGame />);
  fireEvent.pointerDown(screen.getByTestId('title-screen'));
}

function play() {
  open();
  fireEvent.click(screen.getByRole('button', { name: 'Race' }));
}

describe('Drive', () => {
  beforeEach(() => {
    for (const f of Object.values(engine)) if (typeof f === 'function') f.mockClear();
    for (const f of Object.values(garage)) f.mockClear();
    garageArgs.mockClear();
    push.mockClear();
    window.localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
  });

  it('starts the engine on the top track (the Golden Track); the menu names it and opens on its tracks', () => {
    play();
    expect(engine.start).toHaveBeenCalled();
    const menu = screen.getByRole('button', { name: 'Menu' });
    expect(menu.textContent).toContain('Golden Track');
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull();
    fireEvent.click(menu);
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeDefined();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Tracks',
      'Garage',
      'World',
      'Settings',
    ]);
    expect(screen.getByRole('tab', { name: 'Tracks' }).getAttribute('aria-selected')).toBe('true');
    for (const n of [
      'Golden Track',
      'Neon District',
      'Canyon Race',
      'Sky Canyon',
      'Chinatown Run',
      'Night Rain',
      'Coast Road',
      'Mars',
      'Salt Flat',
    ]) {
      expect(screen.getByRole('button', { name: n })).toBeDefined();
    }
    expect(screen.getByRole('button', { name: 'Golden Track' }).getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('switches the five rivals on from the World category and keeps it', () => {
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('tab', { name: 'World' }));
    fireEvent.click(screen.getByRole('button', { name: '5 rivals' }));
    expect(engine.setDesign).toHaveBeenLastCalledWith(expect.objectContaining({ rivals: true }));
    expect(JSON.parse(window.localStorage.getItem(DESIGN_KEY) ?? '{}').rivals).toBe(true);
  });

  it('picks the water city look, Vintage, Mist or Neon, from the World category and keeps it', () => {
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('tab', { name: 'World' }));
    fireEvent.click(screen.getByRole('button', { name: 'Neon' }));
    expect(engine.setDesign).toHaveBeenLastCalledWith(
      expect.objectContaining({ waterLook: 'neon' }),
    );
    expect(JSON.parse(window.localStorage.getItem(DESIGN_KEY) ?? '{}').waterLook).toBe('neon');
    fireEvent.click(screen.getByRole('button', { name: 'Mist' }));
    expect(engine.setDesign).toHaveBeenLastCalledWith(
      expect.objectContaining({ waterLook: 'mist' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Vintage' }));
    expect(engine.setDesign).toHaveBeenLastCalledWith(
      expect.objectContaining({ waterLook: 'vintage' }),
    );
  });

  it('opens the world asked for in the address', async () => {
    window.history.replaceState(null, '', '/geometry-field/drive?world=coast');
    render(<DriveGame />);
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('button', { name: 'Coast Road' }).getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('drives the linked world, not the title shot of the Golden Track (2026-12-05)', () => {
    window.history.replaceState(null, '', '/geometry-field/drive?world=fiji');
    render(<DriveGame />);
    expect(engine.setTitleShot).not.toHaveBeenCalledWith(true);
    expect(engine.setWorld).not.toHaveBeenCalledWith('gold');
  });

  it('switches worlds on the number keys and restarts on Backspace', () => {
    play();
    fireEvent.keyDown(window, { key: '6' });
    expect(engine.setWorld).toHaveBeenCalledWith('canyon');
    fireEvent.keyDown(window, { key: '4' });
    expect(engine.setWorld).toHaveBeenCalledWith('neon');
    fireEvent.keyDown(window, { key: '3' });
    expect(engine.setWorld).toHaveBeenCalledWith('mars');
    // On Mars 1 2 3 are its attacks, not a change of track.
    fireEvent.keyDown(window, { key: '1' });
    expect(engine.setWorld).toHaveBeenLastCalledWith('mars');
    expect(engine.fireAttack).toHaveBeenLastCalledWith('shark');
    fireEvent.keyDown(window, { key: 'Backspace' });
    expect(engine.startIntro).toHaveBeenLastCalledWith(true);
  });

  it("crosses into Nova City through the lake's far gate, as the ring would (2026-12-17)", () => {
    window.history.replaceState(null, '', '/geometry-field/drive?world=chinatown');
    render(<DriveGame />);
    act(() => cross?.('nova'));
    expect(engine.setWorld).toHaveBeenLastCalledWith('nova');
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('button', { name: 'Nova City' }).getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('turns the rear-view mirror on and off with R and the Mirror button (2026-12-05)', () => {
    play();
    engine.toggleMirror.mockReturnValueOnce(true);
    fireEvent.keyDown(window, { key: 'r' });
    expect(engine.toggleMirror).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('drive-mirror')).not.toBeNull();
    engine.toggleMirror.mockReturnValueOnce(false);
    fireEvent.pointerDown(screen.getByTestId('drive-mirror-button'));
    expect(engine.toggleMirror).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('drive-mirror')).toBeNull();
  });

  it('pushes and rolls on Q and E (2026-12-05)', () => {
    play();
    fireEvent.keyDown(window, { key: 'q' });
    expect(engine.move).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(window, { key: 'e' });
    expect(engine.move).toHaveBeenLastCalledWith(-1);
  });

  it('the ship powers (docs/specs/drive-powers.md): J K L fire, T switches, P the tree, kept on the device', () => {
    const kept = gainXp({ ...START_LOADOUT, school: 'fire' }, 'fire', 300);
    window.localStorage.setItem(POWERS_KEY, JSON.stringify(kept));
    play();
    expect(engine.setPowers).toHaveBeenCalledWith(kept);
    fireEvent.keyDown(window, { key: 'j' });
    expect(engine.firePower).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(window, { key: 'l' });
    expect(engine.firePower).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(window, { key: 't' });
    expect(engine.switchSchool).toHaveBeenCalled();
    const powers = {
      loadout: kept,
      energy: 80,
      ready: [true, true, false],
      active: [false, false, false],
    };
    act(() => hud?.({ speed: 0, time: null, best: null, record: false, running: true, powers }));
    expect(screen.getByTestId('drive-powers')).toBeTruthy();
    fireEvent.click(screen.getByTestId('drive-power-flame'));
    expect(engine.firePower).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByTestId('drive-raise-flame'));
    expect(engine.setPowers).toHaveBeenLastCalledWith(
      expect.objectContaining({ ranks: expect.objectContaining({ flame: 2 }) }),
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('drive-power-tree')).toBeNull();
    // Mastery earned in the race is kept.
    const earned = gainXp(kept, 'fire', 50);
    act(() =>
      hud?.({
        speed: 0,
        time: null,
        best: null,
        record: false,
        running: true,
        powers: { ...powers, loadout: earned },
      }),
    );
    expect(JSON.parse(window.localStorage.getItem(POWERS_KEY) ?? '{}').xp.fire).toBe(350);
    fireEvent.click(screen.getByTestId('drive-powers-tree'));
    expect(screen.getByTestId('drive-power-tree')).toBeTruthy();
  });

  it('drives with the keys: throttle, steer, boost', () => {
    play();
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'a' });
    fireEvent.keyDown(window, { key: ' ' });
    expect(engine.setControls).toHaveBeenLastCalledWith({
      throttle: 1,
      steer: 1,
      boost: 1,
      handbrake: false,
    });
    fireEvent.keyUp(window, { key: 'ArrowUp' });
    fireEvent.keyUp(window, { key: 'a' });
    fireEvent.keyUp(window, { key: ' ' });
    expect(engine.setControls).toHaveBeenLastCalledWith({
      throttle: 0,
      steer: 0,
      boost: 0,
      handbrake: false,
    });
  });

  it('holds the handbrake with F or the Handbrake button', () => {
    play();
    fireEvent.keyDown(window, { key: 'f' });
    expect(engine.setControls.mock.calls.at(-1)?.[0].handbrake).toBe(true);
    fireEvent.keyUp(window, { key: 'f' });
    expect(engine.setControls.mock.calls.at(-1)?.[0].handbrake).toBe(false);
    const b = screen.getByRole('button', { name: /Handbrake/ });
    fireEvent.pointerDown(b, { pointerId: 3 });
    expect(engine.setControls.mock.calls.at(-1)?.[0].handbrake).toBe(true);
    expect(b.getAttribute('aria-pressed')).toBe('true');
    fireEvent.pointerUp(b, { pointerId: 3 });
    expect(engine.setControls.mock.calls.at(-1)?.[0].handbrake).toBe(false);
  });

  it('shows the drift score, its combo while sliding, and the best', () => {
    play();
    const base = { speed: 180, time: '20.00', best: null, record: false, running: true };
    act(() => hud?.({ ...base, drift: 1240, driftBest: 3120, combo: 2.5 }));
    expect(screen.getByTestId('drive-hud').textContent).toContain('drift 1240 ×2.5');
    act(() => hud?.({ ...base, drift: 1300, driftBest: 3120, combo: null }));
    expect(screen.getByTestId('drive-hud').textContent).toContain('drift 1300 · best 3120');
  });

  it('shows the near-miss streak quietly from two up, and nothing without one', () => {
    play();
    const base = { speed: 300, time: '20.00', best: null, record: false, running: true };
    act(() => hud?.({ ...base, streak: 3 }));
    expect(screen.getByTestId('drive-streak').textContent).toBe('close ×3');
    act(() => hud?.({ ...base, streak: null }));
    expect(screen.queryByTestId('drive-streak')).toBeNull();
  });

  it('on a phone keeps the road calm and gives a Boost button: Mirror and the tree behind "⋯" (2026-12-17)', () => {
    const was = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (q: string) => ({
        matches: q === '(pointer: coarse)',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });
    play();
    const powers = {
      loadout: START_LOADOUT,
      energy: 80,
      ready: [true, true, false],
      active: [false, false, false],
    };
    const base = { speed: 300, time: '20.00', best: '19.00', record: false, running: true };
    act(() => hud?.({ ...base, streak: 3, takedowns: 2, place: 4, racers: 6, powers }));
    const stats = screen.getByTestId('drive-hud');
    expect(stats.style.bottom).toBe('52px');
    expect(stats.textContent).toContain('P4');
    expect(screen.queryByTestId('drive-streak')).toBeNull();
    expect(screen.queryByTestId('drive-takedowns')).toBeNull();
    expect(stats.textContent).not.toContain('20.00');
    expect(screen.queryByTestId('drive-powers-tree')).toBeNull();
    expect(screen.queryByTestId('drive-mirror-button')).toBeNull();
    fireEvent.pointerDown(screen.getByTestId('drive-more-button'));
    engine.toggleMirror.mockReturnValueOnce(true);
    fireEvent.pointerDown(screen.getByTestId('drive-mirror-button'));
    expect(engine.toggleMirror).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.pointerDown(screen.getByTestId('drive-more-button'));
    fireEvent.pointerDown(screen.getByTestId('drive-more-tree'));
    expect(screen.getByTestId('drive-power-tree')).toBeTruthy();
    // Holding Boost drives and boosts; letting go stops both.
    act(() => hud?.({ ...base, place: 4, racers: 6, powers, boost: { level: 0.5, dry: false } }));
    expect(screen.getByTestId('drive-boost-fill').style.height).toBe('50%');
    expect(screen.getAllByLabelText('Boost')).toHaveLength(1);
    const boost = screen.getByTestId('drive-boost-button');
    fireEvent.pointerDown(boost, { pointerId: 5 });
    expect(engine.setControls.mock.calls.at(-1)?.[0]).toMatchObject({ throttle: 1, boost: 1 });
    expect(boost.getAttribute('aria-pressed')).toBe('true');
    fireEvent.pointerUp(boost, { pointerId: 5 });
    expect(engine.setControls.mock.calls.at(-1)?.[0]).toMatchObject({ throttle: 0, boost: 0 });
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: was });
  });

  it('picks what an obstacle does from the World category and keeps it', () => {
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('tab', { name: 'World' }));
    fireEvent.click(screen.getByRole('button', { name: 'One life' }));
    expect(engine.setDesign).toHaveBeenLastCalledWith(expect.objectContaining({ crashes: 'out' }));
    expect(JSON.parse(window.localStorage.getItem(DESIGN_KEY) ?? '{}').crashes).toBe('out');
  });

  it("links to the full Garage page in the app, but not on the game's own site", () => {
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Garage' }));
    expect(screen.getByRole('link', { name: 'Full garage ›' })).toBeDefined();
    cleanup();
    render(<DriveGame standalone />);
    fireEvent.pointerDown(screen.getByTestId('title-screen'));
    fireEvent.click(screen.getByRole('button', { name: 'Race' }));
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Garage' }));
    expect(screen.queryByRole('link', { name: 'Full garage ›' })).toBeNull();
  });

  it('opens the menu, remembers a design choice and closes on Esc; Esc again goes back', () => {
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeDefined();
    expect(engine.setPreview).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole('tab', { name: 'Garage' }));
    fireEvent.click(screen.getByRole('button', { name: 'Old chrome' }));
    fireEvent.click(screen.getByRole('button', { name: 'Green plasma' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hover ship' }));
    fireEvent.click(screen.getByRole('tab', { name: 'World' }));
    fireEvent.click(screen.getByRole('button', { name: 'Snowstorm' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Drift' }));
    fireEvent.click(screen.getByRole('button', { name: 'Plain' }));
    const saved = JSON.parse(window.localStorage.getItem(DESIGN_KEY) ?? '{}');
    expect(saved).toMatchObject({
      hull: 'oldChrome',
      fire: 'plasma',
      weather: 'snowstorm',
      mode: 'drift',
      gauge: 'plain',
    });
    expect(saved.vehicle.gold).toBe('ship');
    expect(engine.setDesign).toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(push).not.toHaveBeenCalled();
    // Esc again pauses; Leave goes back.
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByTestId('pause-menu')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(push).toHaveBeenCalledWith(BACK_HREF);
  });

  it('shows the speed and the run quietly', () => {
    play();
    act(() => hud?.({ speed: 214, time: '41.27', best: '39.80', record: false, running: false }));
    const h = screen.getByTestId('drive-hud');
    expect(h.textContent).toContain('214');
    expect(h.textContent).toContain('41.27');
    expect(h.textContent).toContain('best 39.80');
    act(() => hud?.({ speed: 100, time: '12.00', best: '39.80', record: false, running: true }));
    expect(screen.getByTestId('drive-hud').textContent).not.toContain('best');
  });

  it('drives on touch: hold the left of the screen to steer left', () => {
    play();
    const root = screen.getByTestId('drive');
    fireEvent.pointerDown(root, { pointerType: 'touch', pointerId: 1, clientX: 10 });
    const last = engine.setControls.mock.calls.at(-1)?.[0];
    expect(last.throttle).toBe(1);
    expect(last.steer).toBeGreaterThan(0);
    fireEvent.pointerUp(root, { pointerType: 'touch', pointerId: 1, clientX: 10 });
    expect(engine.setControls.mock.calls.at(-1)?.[0].throttle).toBe(0);
  });

  it('opens on the track ring: the screens turn, the world behind follows, Race drives in', () => {
    vi.useFakeTimers();
    open();
    const ring = screen.getByTestId('track-ring');
    expect(ring).toBeDefined();
    expect(engine.setPreview).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Golden Track' }).getAttribute('aria-current')).toBe(
      'true',
    );
    expect(screen.getByTestId('track-map')).toBeDefined();
    // Only the racing tracks stand on the ring; the others wait under In development.
    expect(screen.queryByRole('button', { name: 'The Symphony' })).toBeNull();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('button', { name: 'Chinatown Run' }).getAttribute('aria-current')).toBe(
      'true',
    );
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(engine.setWorld).toHaveBeenLastCalledWith('chinatown');
    // The ring's keys don't drive the car.
    expect(engine.setControls).not.toHaveBeenCalledWith(expect.objectContaining({ steer: -1 }));
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    // Past the top it wraps round to the last racing track.
    expect(screen.getByRole('button', { name: 'Neon District' }).getAttribute('aria-current')).toBe(
      'true',
    );
    // Down shows the tracks in development.
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(screen.getByRole('tab', { name: 'In development' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'The Symphony' }).getAttribute('aria-current')).toBe(
      'true',
    );
    expect(screen.getByText('A road made of mathematics')).toBeDefined();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.queryByTestId('track-ring')).toBeNull();
    expect(engine.startIntro).toHaveBeenCalledWith();
    expect(engine.setPreview).toHaveBeenLastCalledWith(false);
    vi.useRealTimers();
  });

  it('comes back to the track ring from the menu', () => {
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: /Track ring/ }));
    expect(screen.getByTestId('track-ring')).toBeDefined();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('track-ring')).toBeNull();
    expect(push).not.toHaveBeenCalled();
  });

  it('links from the menu to the space battle', () => {
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('link', { name: /Space battle/ }).getAttribute('href')).toBe(
      '/geometry-field/space',
    );
  });

  it('plays the race intro: the name while flying, any key skips, click to start, the countdown, GO', () => {
    play();
    expect(engine.startIntro).toHaveBeenCalledWith();
    act(() => intro?.({ phase: 'fly', lit: 0, go: false }));
    expect(screen.getByTestId('race-intro').textContent).toContain('Golden Track');
    expect(screen.queryByRole('button', { name: /Handbrake/ })).toBeDefined();
    fireEvent.keyDown(window, { key: 'x' });
    expect(engine.skipIntro).toHaveBeenCalled();
    act(() => intro?.({ phase: 'ready', lit: 0, go: false }));
    expect(screen.getByText('Click to start')).toBeDefined();
    fireEvent.pointerDown(screen.getByTestId('race-intro'));
    expect(engine.launch).toHaveBeenCalledTimes(1);
    // Holding ↑ at the grid also starts it, and is still held at GO.
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(engine.launch).toHaveBeenCalledTimes(2);
    expect(engine.setControls).toHaveBeenLastCalledWith(expect.objectContaining({ throttle: 1 }));
    act(() => intro?.({ phase: 'count', lit: 2, go: false }));
    expect(screen.getByTestId('race-intro').textContent).toContain('2');
    act(() => intro?.({ phase: 'go', lit: 3, go: true }));
    expect(screen.getByText('GO')).toBeDefined();
    act(() => intro?.(null));
    expect(screen.queryByTestId('race-intro')).toBeNull();
  });

  it('opens on the title, then the ring on the track raced last', () => {
    window.localStorage.setItem(LAST_TRACK_KEY, 'neon');
    render(<DriveGame />);
    expect(screen.getByTestId('title-screen').textContent).toContain('Colour Drive');
    expect(screen.queryByTestId('track-ring')).toBeNull();
    // Behind the title the Golden Track drives itself in the hover ship.
    expect(engine.setPreview).toHaveBeenLastCalledWith(false);
    expect(engine.setWorld).toHaveBeenCalledWith('gold');
    expect(engine.setTitleShot).toHaveBeenLastCalledWith(true);
    fireEvent.keyDown(window, { key: 'x' });
    expect(screen.queryByTestId('title-screen')).toBeNull();
    expect(engine.setTitleShot).toHaveBeenLastCalledWith(false);
    expect(engine.setWorld).toHaveBeenLastCalledWith('neon');
    expect(screen.getByRole('button', { name: 'Neon District' }).getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('pauses on Esc while driving: resume, restart at the grid, or back to the tracks', () => {
    play();
    act(() => intro?.(null));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByTestId('pause-menu')).toBeDefined();
    expect(engine.setPreview).toHaveBeenLastCalledWith(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('pause-menu')).toBeNull();
    expect(engine.setPreview).toHaveBeenLastCalledWith(false);
    fireEvent.keyDown(window, { key: 'Escape' });
    engine.startIntro.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
    expect(engine.startIntro).toHaveBeenCalledWith(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Tracks' }));
    expect(screen.getByTestId('track-ring')).toBeDefined();
  });

  it('shows the results when a course is run: place, time, best, everyone, race again', () => {
    play();
    act(() =>
      finish?.({
        time: '1:41.23',
        best: '1:39.50',
        record: false,
        place: 2,
        standings: [
          { name: 'Cyan', colour: '#18c8e0', you: false },
          { name: 'You', colour: '#c8923f', you: true },
          { name: 'Rose', colour: '#e04a8a', you: false },
        ],
      }),
    );
    const sheet = screen.getByTestId('race-results');
    expect(sheet.textContent).toContain('2nd');
    expect(sheet.textContent).toContain('1:41.23');
    expect(sheet.textContent).toContain('best 1:39.50');
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '1Cyan',
      '2You',
      '3Rose',
    ]);
    engine.startIntro.mockClear();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(engine.startIntro).toHaveBeenCalledWith(true);
    expect(screen.queryByTestId('race-results')).toBeNull();
  });

  it('opens the design space from the track ring and goes back to it', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Design' }));
    expect(screen.getByTestId('design-space')).toBeDefined();
    expect(engine.setAutopilot).toHaveBeenLastCalledWith(true);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('Slide fire')).toBeDefined();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('design-space')).toBeNull();
    expect(engine.setAutopilot).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('button', { name: 'Race' })).toBeDefined();
  });

  it('keeps the design space clear of the road: no driving controls, the map only when asked', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Design' }));
    expect(screen.queryByTestId('drive-hud')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Handbrake/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mirror' })).toBeNull();
    expect(screen.getByTestId('design-bar')).toBeDefined();
    expect(screen.queryByTestId('design-map')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Map' }));
    expect(screen.getByTestId('design-map')).toBeDefined();
    fireEvent.keyDown(window, { key: 'm' });
    expect(screen.queryByTestId('design-map')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next category' }));
    expect(screen.getByText('Slide fire')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Tracks' }));
    expect(screen.queryByTestId('design-space')).toBeNull();
  });

  it('the Garage category: your ride big on the turntable, the game resting, every part remembered', () => {
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.queryByTestId('menu-garage')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Garage' }));
    expect(screen.getByTestId('menu-garage')).toBeDefined();
    expect(garage.start).toHaveBeenCalled();
    expect(engine.stop).toHaveBeenCalled();
    // The Golden Track's vehicle is the ship by default: the turntable shows it.
    expect(garageArgs.mock.calls.at(-1)?.[2]).toBe('ship');
    // The ship's parts, then the car's bodies.
    fireEvent.click(screen.getByRole('button', { name: 'Four' }));
    expect(garage.setRide).toHaveBeenLastCalledWith(
      expect.objectContaining({ reactors: 'quad' }),
      'ship',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Car' }));
    for (const n of ['Classic GT', 'UFO Classic', 'Garbage Ride'])
      expect(screen.getByRole('button', { name: n })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Garbage Ride' }));
    expect(garage.setRide).toHaveBeenLastCalledWith(
      expect.objectContaining({ body: 'garbage' }),
      'car',
    );
    // Your own paint: a colour picker.
    fireEvent.click(screen.getByRole('button', { name: 'Paint' }));
    fireEvent.change(screen.getByLabelText('Your colour'), { target: { value: '#aa3311' } });
    const saved = JSON.parse(window.localStorage.getItem(DESIGN_KEY) ?? '{}');
    expect(saved).toMatchObject({
      body: 'garbage',
      hull: 'paint',
      paint: '#aa3311',
      reactors: 'quad',
    });
    expect(window.localStorage.getItem(MENU_TAB_KEY)).toBe('garage');
    // The ride chosen is the ride on every track (2026-12-18: "I changed car but didn't see new
    // ride"), not only the one open when it was chosen.
    expect(new Set(Object.values(saved.vehicle))).toEqual(new Set(['car']));
    // Leaving the Garage wakes the game.
    engine.start.mockClear();
    fireEvent.click(screen.getByRole('tab', { name: 'Settings' }));
    expect(screen.queryByTestId('menu-garage')).toBeNull();
    expect(garage.dispose).toHaveBeenCalled();
    expect(engine.start).toHaveBeenCalled();
  });

  it('the menu is keyboard first: left and right change category, up and down move through the choices', () => {
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    const tracks = screen.getByRole('tab', { name: 'Tracks' });
    expect(document.activeElement).toBe(tracks);
    fireEvent.keyDown(tracks, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Garage' }).getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Garage' }));
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowLeft' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowLeft' });
    expect(screen.getByRole('tab', { name: 'Settings' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' });
    expect(document.activeElement?.textContent).toBe('Easy');
    // The arrows never reach the car while the menu is open.
    expect(engine.setControls).not.toHaveBeenCalledWith(expect.objectContaining({ steer: 1 }));
  });

  it('opens the menu on the category used last', () => {
    window.localStorage.setItem(MENU_TAB_KEY, 'world');
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('tab', { name: 'World' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('button', { name: 'Snowstorm' })).toBeDefined();
  });
});

describe('Drive sound', () => {
  const w = window as unknown as { AudioContext?: unknown };
  beforeEach(() => {
    FakeAudioContext.made = [];
    w.AudioContext = FakeAudioContext;
    window.localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    driveSound.close();
    delete w.AudioContext;
  });

  it('starts the audio only on a gesture, then plays the countdown and the finish', () => {
    render(<DriveGame />);
    expect(FakeAudioContext.made).toHaveLength(0);
    fireEvent.pointerDown(screen.getByTestId('title-screen'));
    expect(FakeAudioContext.made).toHaveLength(1);
    const ctx = FakeAudioContext.made[0];
    fireEvent.click(screen.getByRole('button', { name: 'Race' }));
    const before = ctx.oscs().length;
    act(() => {
      intro?.({ phase: 'count', lit: 1, go: false });
      intro?.({ phase: 'count', lit: 2, go: false });
      intro?.({ phase: 'count', lit: 3, go: false });
      intro?.({ phase: 'count', lit: 0, go: true });
      intro?.(null);
    });
    expect(ctx.oscs().length).toBe(before + 4);
    act(() => {
      hud?.({ speed: 180, gear: 4, revs: 0.6, drift: null, driftBest: null, combo: null });
    });
    expect(ctx.oscs()[0].frequency.value).toBeGreaterThan(46);
    const beforeFinish = ctx.oscs().length;
    act(() => {
      finish?.({ time: '1:02.3', best: null, record: false, place: 2, standings: [] });
    });
    expect(ctx.oscs().length).toBeGreaterThan(beforeFinish);
  });

  it('mutes from the menu and remembers it, with a master volume', () => {
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Settings' }));
    const muted = screen.getByRole('button', { name: 'Muted' });
    fireEvent.click(muted);
    expect(muted.getAttribute('aria-pressed')).toBe('true');
    expect(JSON.parse(window.localStorage.getItem(SOUND_KEY) ?? '{}').muted).toBe(true);
    fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), { target: { value: '30' } });
    expect(JSON.parse(window.localStorage.getItem(SOUND_KEY) ?? '{}')).toEqual({
      muted: true,
      volume: 0.3,
    });
    cleanup();
    play();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    // The menu remembers its category, so it opens on Settings again.
    expect(screen.getByRole('button', { name: 'Muted' }).getAttribute('aria-pressed')).toBe('true');
    expect((screen.getByRole('slider', { name: 'Volume' }) as HTMLInputElement).value).toBe('30');
  });
});
