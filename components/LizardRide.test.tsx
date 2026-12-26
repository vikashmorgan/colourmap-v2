import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RideStatus } from '@/components/ride/scene';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, fire: false };
  onStatus: (s: RideStatus) => void = () => {};
  onEvents = () => {};
  act = vi.fn();
  gather = vi.fn();
  leap = vi.fn();
  swapGun = vi.fn();
  standUp = vi.fn();
  kickflip = vi.fn();
  boost = vi.fn();
  breathe = vi.fn();
  again = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  pause = vi.fn();
  resume = vi.fn();
  spot = { x: -640, z: 2590, yaw: 0 };
  where = () => this.spot;
  now: Partial<RideStatus> = {};
  status = () => status(this.now);
  constructor(
    _c: HTMLCanvasElement,
    readonly opts: { who?: string; game?: boolean; boss?: boolean },
  ) {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
vi.mock('@/components/ride/scene', () => ({ RideScene: FakeScene }));
vi.mock('@/components/space/MarsMap', () => ({
  default: ({ found, onClose }: { found: string[]; onClose: () => void }) => (
    <button type="button" data-testid="map" onClick={onClose}>
      {found.join(' ')}
    </button>
  ),
}));
vi.mock('@/components/ThroneRoom', () => ({
  default: ({ onLeave }: { onLeave: () => void }) => (
    <button type="button" onClick={onLeave}>
      Back to Mars
    </button>
  ),
}));

import LizardRide from './LizardRide';

const status = (o: Partial<RideStatus> = {}): RideStatus => ({
  riding: true,
  action: null,
  snail: false,
  gun: 'ray',
  fire: true,
  up: false,
  glide: false,
  ready: true,
  life: 100,
  wave: 0,
  beaten: 0,
  over: false,
  door: false,
  riddle: null,
  crabs: 0,
  boss: null,
  scene: false,
  say: null,
  ...o,
});

async function mount() {
  render(<LizardRide />);
  await waitFor(() => expect(FakeScene.made.length).toBe(1));
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  return FakeScene.made[0];
}

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
});
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
});

describe('LizardRide', () => {
  it('opens the map over a Mars that stands still, and goes on from there', async () => {
    const s = await mount();
    fireEvent.keyDown(window, { key: 'w' });
    expect(s.pad.y).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: 'Map' }));
    expect(s.pause).toHaveBeenCalledTimes(1);
    expect(s.pad).toEqual({ x: 0, y: 0, fire: false });
    const map = await screen.findByTestId('map');
    expect(map.textContent).toBe('dunes');
    fireEvent.keyDown(window, { key: 'g' });
    expect(s.swapGun).not.toHaveBeenCalled();
    fireEvent.click(map);
    expect(s.resume).toHaveBeenCalledWith();
    expect(screen.queryByTestId('map')).toBeNull();
    fireEvent.keyDown(window, { key: 'n' });
    expect(await screen.findByTestId('map')).toBeTruthy();
    expect(s.pause).toHaveBeenCalledTimes(2);
  });

  it('says when a new place is on your map, once', async () => {
    const s = await mount();
    act(() => s.onStatus(status()));
    expect(screen.getByTestId('say').textContent).toBe('On your map: The Dunes');
    s.spot = { x: -1110, z: 3420, yaw: 0 };
    act(() => s.onStatus(status({ say: 'All clear.' })));
    expect(screen.getByTestId('say').textContent).toBe('All clear.');
    act(() => s.onStatus(status()));
    expect(screen.getByTestId('say').textContent).toBe('All clear.');
  });

  it('keeps the map away from the film shots and the end', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ over: true })));
    expect(screen.queryByRole('button', { name: 'Map' })).toBeNull();
    fireEvent.keyDown(window, { key: 'n' });
    expect(s.pause).not.toHaveBeenCalled();
  });

  it('says it is getting ready, then hands over the reins', async () => {
    render(<LizardRide />);
    expect(screen.getByRole('status').textContent).toBe('Saddling the lizard');
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(screen.getByRole('link', { name: 'Space' }).getAttribute('href')).toBe(
      '/geometry-field/space',
    );
  });

  it('offers the bicycle instead, but not in the middle of the game', async () => {
    await mount();
    expect(screen.getByRole('link', { name: 'Bicycle' }).getAttribute('href')).toBe('/petit-velo');
    cleanup();
    render(<LizardRide game />);
    expect(screen.queryByRole('link', { name: 'Bicycle' })).toBeNull();
  });

  it('puts Lantern in the saddle, or Shades when you swapped', async () => {
    expect((await mount()).opts.who).toBe('lantern');
    cleanup();
    FakeScene.made = [];
    sessionStorage.setItem('drive.space.character', 'shades');
    expect((await mount()).opts.who).toBe('shades');
  });

  it('steers with one thumb while the other holds Fire', async () => {
    const s = await mount();
    const stick = screen.getByTestId('ride-stick');
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 80, clientY: 300 });
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: 80, clientY: 200 });
    expect(s.pad.y).toBe(1);
    const fire = screen.getByTestId('fire');
    fireEvent.pointerDown(fire, { pointerId: 2 });
    expect(s.pad).toEqual({ x: 0, y: 1, fire: true });
    fireEvent.pointerUp(stick, { pointerId: 1 });
    expect(s.pad).toEqual({ x: 0, y: 0, fire: true });
    fireEvent.pointerUp(fire, { pointerId: 2 });
    expect(s.pad.fire).toBe(false);
  });

  it('leaps, changes gun, and gets off and on from its buttons', async () => {
    const s = await mount();
    const leap = screen.getByTestId('leap');
    fireEvent.pointerDown(leap);
    expect(s.gather).toHaveBeenCalledTimes(1);
    expect(s.leap).not.toHaveBeenCalled();
    fireEvent.pointerUp(leap);
    expect(s.leap).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('gun'));
    expect(s.swapGun).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('action')).toBeNull();
    act(() => s.onStatus(status({ action: { do: 'off', to: 'lizard' } })));
    fireEvent.click(screen.getByRole('button', { name: 'Get off' }));
    expect(s.act).toHaveBeenCalled();
    act(() => s.onStatus(status({ riding: false, action: { do: 'on', to: 'lizard' } })));
    expect(screen.getByRole('button', { name: 'Climb on' })).toBeDefined();
    expect(screen.queryByTestId('leap')).toBeNull();
  });

  it('offers the jump across, and only a snail’s own buttons while you sit on one', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ action: { do: 'jump', to: 'snail' } })));
    fireEvent.click(screen.getByRole('button', { name: 'Jump on the snail' }));
    expect(s.act).toHaveBeenCalledTimes(1);
    act(() =>
      s.onStatus(status({ riding: false, snail: true, action: { do: 'jump', to: 'lizard' } })),
    );
    expect(screen.getByRole('button', { name: 'Jump on the lizard' })).toBeDefined();
    expect(screen.getByTestId('boost')).toBeDefined();
    for (const id of ['stand', 'leap', 'flip']) expect(screen.queryByTestId(id)).toBeNull();
  });

  it('stands the lizard up, boosts and kickflips, by button and by key', async () => {
    const s = await mount();
    fireEvent.click(screen.getByRole('button', { name: 'Stand up' }));
    fireEvent.keyDown(window, { key: 'r' });
    expect(s.standUp).toHaveBeenCalledTimes(2);
    act(() => s.onStatus(status({ up: true })));
    expect(screen.getByRole('button', { name: 'All fours' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Superboost' }));
    fireEvent.keyDown(window, { key: 'Shift' });
    expect(s.boost).toHaveBeenCalledTimes(2);
    // While it is not ready a press is remembered, so the button never goes dead.
    act(() => s.onStatus(status({ glide: true, ready: false })));
    fireEvent.click(screen.getByTestId('boost'));
    expect(s.boost).toHaveBeenCalledTimes(3);
    fireEvent.click(screen.getByRole('button', { name: 'Kickflip' }));
    fireEvent.keyDown(window, { key: 'k' });
    expect(s.kickflip).toHaveBeenCalledTimes(2);
    expect(s.gather).not.toHaveBeenCalled();
    act(() => s.onStatus(status({ riding: false })));
    for (const id of ['stand', 'boost', 'flip']) expect(screen.queryByTestId(id)).toBeNull();
  });

  it('takes every button as the finger comes down, once, while the other thumb steers', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ action: { do: 'jump', to: 'snail' } })));
    fireEvent.pointerDown(screen.getByTestId('ride-stick'), {
      pointerId: 1,
      clientX: 80,
      clientY: 300,
    });
    const calls = {
      boost: s.boost,
      gun: s.swapGun,
      fireball: s.breathe,
      stand: s.standUp,
      flip: s.kickflip,
      action: s.act,
    };
    for (const [id, call] of Object.entries(calls)) {
      const button = screen.getByTestId(id);
      fireEvent.pointerDown(button, { pointerId: 2 });
      expect(call, id).toHaveBeenCalledTimes(1);
      fireEvent.pointerUp(button, { pointerId: 2 });
      // The click a browser sends after a lone finger counts for nothing more.
      fireEvent.click(button, { detail: 1 });
      expect(call, id).toHaveBeenCalledTimes(1);
    }
  });

  it('names the weapon in your hand and the next one, and swings the lightsaber', async () => {
    const s = await mount();
    expect(screen.getByTestId('gun').textContent).toBe('Ray gun');
    expect(screen.getByTestId('fire').textContent).toBe('Fire');
    act(() => s.onStatus(status({ gun: 'saber' })));
    const button = screen.getByRole('button', {
      name: 'Change weapon, now Lightsaber, next Ray machine gun',
    });
    expect(button.textContent).toBe('Lightsaber');
    expect(screen.getByTestId('fire').textContent).toBe('Swing');
  });

  it('spits a fireball from its own button or Q, on the lizard only', async () => {
    const s = await mount();
    fireEvent.click(screen.getByRole('button', { name: 'Fireball' }));
    fireEvent.keyDown(window, { key: 'q' });
    expect(s.breathe).toHaveBeenCalledTimes(2);
    expect(s.pad.fire).toBe(false);
    act(() => s.onStatus(status({ riding: false, snail: true })));
    expect(screen.queryByTestId('fireball')).toBeNull();
    expect(screen.getByTestId('gun')).toBeDefined();
  });

  it('as a game shows the life left, and lets you ride again when it is gone', async () => {
    render(<LizardRide game />);
    await waitFor(() => expect(FakeScene.made.length).toBe(1));
    const s = FakeScene.made[0];
    expect(s.opts?.game).toBe(true);
    expect(screen.getByRole('link', { name: 'Leave' }).getAttribute('href')).toBe('/fights');
    act(() => s.onStatus(status({ life: 64, wave: 2, crabs: 5 })));
    expect(screen.getByLabelText("Lizard's life").getAttribute('value')).toBe('64');
    expect(screen.getByTestId('crabs-left').textContent).toBe('Wave 2: 5 left');
    act(() => s.onStatus(status({ life: 0, wave: 2, beaten: 14, over: true })));
    expect(screen.getByTestId('tally').textContent).toBe('Wave 2, 14 beaten');
    fireEvent.click(screen.getByRole('button', { name: 'Ride again' }));
    expect(s.again).toHaveBeenCalledTimes(1);
  });

  it('points the way to Emperor Tantrum, then shows his life', async () => {
    render(<LizardRide game boss />);
    await waitFor(() => expect(FakeScene.made.length).toBe(1));
    const s = FakeScene.made[0];
    expect(s.opts.boss).toBe(true);
    const boss = { life: 1, lobster: true, hunt: true, at: { way: 'left' as const, far: 240 } };
    act(() => s.onStatus(status({ boss })));
    expect(screen.getByTestId('hunt').textContent).toBe('Emperor Tantrum: to your left, 240 m');
    act(() =>
      s.onStatus(
        status({
          boss: { ...boss, hunt: false },
          scene: true,
          say: 'He is dancing.',
          riddle: 'A thousand rooms and not one door.',
        }),
      ),
    );
    expect(screen.queryByTestId('riddle')).toBeNull();
    // Low in a film shot, off his face.
    expect(screen.getByTestId('say').style.top).toBe('');
    expect(screen.queryByTestId('boss')).toBeNull();
    expect(screen.getByRole('navigation', { name: 'Controls' }).style.opacity).toBe('0');
    act(() => s.onStatus(status({ boss: { ...boss, life: 0.4, hunt: false } })));
    expect(screen.getByTestId('boss').textContent).toBe('Tantrum’s lobster, to your left');
    expect(screen.getByLabelText('The lobster’s life').getAttribute('value')).toBe('0.4');
    act(() => s.onStatus(status({ boss: { ...boss, life: 0.7, lobster: false, hunt: false } })));
    expect(screen.getByLabelText('Emperor Tantrum’s life').getAttribute('value')).toBe('0.7');
  });

  it('counts the crabs and says what happens', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ crabs: 3, say: 'Space crabs!' })));
    expect(screen.getByTestId('crabs-left').textContent).toBe('3 crabs left');
    expect(screen.getByTestId('say').textContent).toBe('Space crabs!');
    act(() => s.onStatus(status({ crabs: 1 })));
    expect(screen.getByTestId('crabs-left').textContent).toBe('1 crab left');
  });

  it('plays from the keyboard, and lets go when the window is left', async () => {
    const s = await mount();
    for (const key of ['w', 'a', ' ', 'j', 'g', 'e']) fireEvent.keyDown(window, { key });
    expect(s.pad).toEqual({ x: -1, y: 1, fire: true });
    for (const f of [s.gather, s.swapGun, s.act]) expect(f).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 'j', repeat: true });
    expect(s.gather).toHaveBeenCalledTimes(1);
    expect(s.leap).not.toHaveBeenCalled();
    fireEvent.keyUp(window, { key: 'j' });
    expect(s.leap).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 'j' });
    fireEvent.keyUp(window, { key: 'a' });
    expect(s.pad.x).toBe(0);
    fireEvent.blur(window);
    expect(s.leap).toHaveBeenCalledTimes(2);
    expect(s.pad).toEqual({ x: 0, y: 0, fire: false });
  });

  it('shows the keys on a computer, the thumb stick on a touch screen', async () => {
    await mount();
    expect(screen.getByTestId('keys').textContent).toMatch(/Shift superboost.*K kickflip/);
    expect(screen.queryByTestId('stick-hint')).toBeNull();
    cleanup();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    await mount();
    expect(screen.getByTestId('stick-hint')).toBeDefined();
    expect(screen.queryByTestId('keys')).toBeNull();
    vi.unstubAllGlobals();
  });

  it('gives the focus back after a click, so Space only fires', async () => {
    await mount();
    const boost = screen.getByRole('button', { name: 'Superboost' });
    boost.focus();
    fireEvent.click(boost);
    expect(document.activeElement).toBe(document.body);
  });

  it('says so when there is no WebGL, and tidies up after itself', async () => {
    const s = await mount();
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
    FakeScene.broken = true;
    render(<LizardRide />);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/WebGL/));
  });

  it('keeps the riddle you are at on the screen until it is solved', async () => {
    const s = await mount();
    expect(screen.queryByTestId('riddle')).toBeNull();
    act(() =>
      s.onStatus(status({ riddle: 'A thousand rooms and not one door.', say: 'All clear.' })),
    );
    expect(screen.getByTestId('riddle').textContent).toBe('A thousand rooms and not one door.');
    // What else is said goes under it.
    const top = () => Number.parseInt(screen.getByTestId('say').style.top.slice(5), 10);
    const under = top();
    act(() => s.onStatus(status()));
    expect(screen.queryByTestId('riddle')).toBeNull();
    expect(top()).toBeLessThan(under);
  });

  it("steps through Dalí's door by button or key, holds Mars still, and comes back", async () => {
    const s = await mount();
    const door = () => screen.queryByRole('button', { name: 'Step through the door' });
    expect(door()).toBeNull();
    fireEvent.keyDown(window, { key: 'f' });
    expect(s.pause).not.toHaveBeenCalled();

    s.now = { door: true };
    act(() => s.onStatus(status(s.now)));
    fireEvent.keyDown(window, { key: 'w' });
    fireEvent.click(door() as HTMLElement);
    expect(s.pause).toHaveBeenCalledTimes(1);
    expect(s.pad).toEqual({ x: 0, y: 0, fire: false });
    const back = await screen.findByRole('button', { name: 'Back to Mars' });
    // The reins are down while you are away.
    fireEvent.keyDown(window, { key: 'k' });
    fireEvent.keyDown(window, { key: ' ' });
    expect(s.kickflip).not.toHaveBeenCalled();
    expect(s.pad.fire).toBe(false);

    fireEvent.click(back);
    expect(s.resume).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Back to Mars' })).toBeNull();
    fireEvent.keyDown(window, { key: 'f' });
    expect(s.pause).toHaveBeenCalledTimes(2);
  });
});
