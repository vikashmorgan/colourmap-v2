import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MothershipStatus } from '@/components/mothership/scene';

const push = vi.fn();
const prefetch = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, prefetch }) }));

class FakeScene {
  static made: FakeScene[] = [];
  start = vi.fn();
  kind: string;
  side: string;
  pad = { x: 0, y: 0, run: false };
  onStatus: (s: MothershipStatus) => void = () => {};
  onCrabs = () => {};
  fire = false;
  swaps = 0;
  armed = false;
  acts = 0;
  disposed = false;
  still = false;
  paint: unknown;
  who: string;
  constructor(
    _c: HTMLCanvasElement,
    opts: { side: string; ship: string; look: unknown; who: string },
  ) {
    this.who = opts.who;
    this.kind = opts.ship;
    this.paint = opts.look;
    this.side = opts.side;
    FakeScene.made.push(this);
  }
  setWho(who: string) {
    this.who = who;
  }
  setLook(look: unknown) {
    this.paint = look;
  }
  stepShip(dir: number) {
    this.kind = dir > 0 ? 'dart' : 'saucer';
    return this.kind;
  }
  act() {
    this.acts++;
    return true;
  }
  status() {
    return { atPod: true, armed: this.armed };
  }
  roll = vi.fn();
  swapGun() {
    this.swaps++;
  }
  pause() {
    this.still = true;
  }
  resume() {
    this.still = false;
  }
  resize() {}
  dispose() {
    this.disposed = true;
  }
}
vi.mock('@/components/mothership/scene', () => ({ MothershipScene: FakeScene }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/ThroneRoom', () => ({
  default: ({ onLeave, back }: { onLeave: () => void; back: string }) => (
    <button type="button" onClick={onLeave}>
      {back}
    </button>
  ),
}));

import { endRush, rushing } from '@/components/space/LaunchRush';
import Mothership, { padOf, sayTime, shipName, walkOf } from './Mothership';

const status = (o: Partial<MothershipStatus> = {}): MothershipStatus => ({
  room: 'hangar',
  action: null,
  atPod: false,
  launching: false,
  events: [],
  armed: false,
  gun: 'ray',
  crabs: 0,
  ...o,
});

async function mount() {
  render(<Mothership />);
  await waitFor(() => expect(FakeScene.made.length).toBeGreaterThan(0));
  return FakeScene.made.at(-1) as FakeScene;
}

beforeEach(() => {
  FakeScene.made = [];
  push.mockReset();
  prefetch.mockReset();
  endRush();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

describe('Mothership', () => {
  it('names the room you are in', async () => {
    const s = await mount();
    expect(screen.getByTestId('room').textContent).toBe('Main hangar');
    act(() => s.onStatus(status({ room: 'temple' })));
    expect(screen.getByTestId('room').textContent).toBe('Temple');
  });

  it('makes you your robot, the others a tap away each, and back', async () => {
    // A choice kept by the first version of this button no longer counts.
    localStorage.setItem('drive.space.character', 'lantern');
    const s = await mount();
    expect(s.who).toBe('yellow');
    fireEvent.click(screen.getByRole('button', { name: 'Play as the detective' }));
    expect(s.who).toBe('detective');
    fireEvent.click(screen.getByRole('button', { name: 'Play as Lantern' }));
    expect(s.who).toBe('lantern');
    expect(FakeScene.made).toHaveLength(1);
    cleanup();
    const again = await mount();
    expect(again.who).toBe('lantern');
    fireEvent.click(screen.getByRole('button', { name: 'Play as your robot' }));
    expect(again.who).toBe('yellow');
  });

  it("steps through Dalí's golden door and back, the ship standing still meanwhile", async () => {
    const s = await mount();
    fireEvent.keyDown(window, { key: 'w' });
    act(() => s.onStatus(status({ room: 'temple', events: [{ type: 'door' }] })));
    const back = await screen.findByRole('button', { name: 'Back to the temple' });
    expect(s.still).toBe(true);
    expect(s.pad.y).toBe(0);
    fireEvent.keyUp(window, { key: 'w' });
    fireEvent.keyDown(window, { key: 'e' });
    expect(s.acts).toBe(0);
    fireEvent.click(back);
    expect(s.still).toBe(false);
    expect(screen.queryByRole('button', { name: 'Back to the temple' })).toBeNull();
    fireEvent.keyDown(window, { key: 'd' });
    expect(s.pad).toEqual({ x: 1, y: 0, run: false });
  });

  it('shows the action button only when something is in reach', async () => {
    const s = await mount();
    expect(screen.queryByTestId('action')).toBeNull();
    act(() => s.onStatus(status({ action: 'Open the seal' })));
    fireEvent.click(screen.getByTestId('action'));
    expect(s.acts).toBe(1);
  });

  it('lets you choose your ship on the pod, with its power', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ atPod: true, action: 'Board your ship' })));
    expect(screen.getByTestId('pod-ship').textContent).toBe('Manta');
    expect(screen.getByTestId('pod-power').textContent).toMatch(/All-rounder/);
    fireEvent.click(screen.getByLabelText('Next ship'));
    expect(screen.getByTestId('pod-ship').textContent).toBe('Dart');
    expect(screen.getByTestId('pod-power').textContent).toMatch(/Fastest/);
  });

  it('flies you into the Space battle with the chosen ship once launched', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ atPod: true })));
    fireEvent.click(screen.getByLabelText('Next ship'));
    act(() => s.onStatus(status({ launching: true, events: [{ type: 'launched' }] })));
    expect(push).toHaveBeenCalledWith('/geometry-field/space?from=hangar');
    expect(JSON.parse(localStorage.getItem('drive.space.design') ?? '{}').ship).toBe('dart');
  });

  it('fills the screen with the light of the tunnel before you go, and clears the panel', async () => {
    const s = await mount();
    const light = screen.getByTestId('launch-rush');
    expect(light.dataset.on).toBe('false');
    act(() => s.onStatus(status({ launching: true, events: [{ type: 'launch' }] })));
    expect(prefetch).toHaveBeenCalledWith('/geometry-field/space?from=hangar');
    expect(screen.getByTestId('room').closest('header')?.style.visibility).toBe('hidden');
    expect(rushing()).toBe(false);
    act(() => s.onStatus(status({ launching: true, events: [{ type: 'away' }] })));
    expect(light.dataset.on).toBe('true');
    expect(rushing()).toBe(true);
    expect(push).not.toHaveBeenCalled();
    // Back in the hangar later: no launch is under way.
    cleanup();
    await mount();
    expect(rushing()).toBe(false);
  });

  it('paints the ship on the pod, and flies it in that paint', async () => {
    localStorage.setItem('drive.space.design', JSON.stringify({ colour: 'sand' }));
    const s = await mount();
    const sand = {
      colour: 'sand',
      wear: 'clean',
      glass: 'black',
      screen: 'none',
      engine: 'turbine',
      neon: 'fire',
      lines: 'edges',
    };
    expect(s.paint).toEqual(sand);
    act(() => s.onStatus(status({ atPod: true })));
    fireEvent.click(screen.getByRole('button', { name: 'Worn' }));
    expect(s.paint).toEqual({ ...sand, wear: 'worn' });
    act(() => s.onStatus(status({ launching: true, events: [{ type: 'launched' }] })));
    expect(JSON.parse(localStorage.getItem('drive.space.design') ?? '{}')).toMatchObject({
      colour: 'sand',
      wear: 'worn',
    });
  });

  it('switches to the pirate mothership', async () => {
    const s = await mount();
    fireEvent.click(screen.getByRole('button', { name: 'Pirates' }));
    await waitFor(() => expect(FakeScene.made.at(-1)?.side).toBe('pirates'));
    expect(s.disposed).toBe(true);
  });

  it('shows what is said', async () => {
    const s = await mount();
    act(() =>
      s.onStatus(status({ events: [{ type: 'say', text: 'The light pours down on you.' }] })),
    );
    expect(screen.getByTestId('say').textContent).toMatch(/light pours/);
  });

  it('walks with a thumb stick (no arrow buttons) and acts with the keyboard', async () => {
    const s = await mount();
    expect(screen.queryByLabelText('Left')).toBeNull();
    const zone = screen.getByTestId('walk-stick');
    fireEvent.pointerDown(zone, { pointerId: 1, clientX: 100, clientY: 500 });
    fireEvent.pointerMove(zone, { pointerId: 1, clientX: 100, clientY: 470 });
    expect(s.pad.y).toBeGreaterThan(0.4);
    expect(s.pad.run).toBe(false);
    fireEvent.pointerMove(zone, { pointerId: 1, clientX: 100, clientY: 380 });
    expect(s.pad).toEqual({ x: 0, y: 1, run: true });
    fireEvent.pointerUp(zone, { pointerId: 1 });
    expect(s.pad.y).toBe(0);
    fireEvent.keyDown(window, { key: 'w' });
    expect(s.pad.y).toBe(1);
    fireEvent.keyUp(window, { key: 'w' });
    fireEvent.keyDown(window, { key: 'e' });
    expect(s.acts).toBe(1);
  });

  it('fires while the Fire button is held, and changes gun, only when the gun is out', async () => {
    const s = await mount();
    expect(screen.queryByTestId('fire')).toBeNull();
    act(() => s.onStatus(status({ armed: true, gun: 'machine', crabs: 1 })));
    expect(screen.getByTestId('gun').textContent).toBe('Ray machine gun');
    expect(screen.getByTestId('crabs-left').textContent).toBe('1 crab left');
    fireEvent.pointerDown(screen.getByTestId('fire'), { pointerId: 2 });
    expect(s.fire).toBe(true);
    fireEvent.pointerUp(screen.getByTestId('fire'), { pointerId: 2 });
    expect(s.fire).toBe(false);
    fireEvent.click(screen.getByTestId('gun'));
    expect(s.swaps).toBe(1);
  });

  it('rolls by button and by key, and changes the ship with other keys', async () => {
    const s = await mount();
    fireEvent.click(screen.getByRole('button', { name: 'Roll' }));
    fireEvent.keyDown(window, { key: 'r' });
    fireEvent.keyDown(window, { key: 'r', repeat: true });
    expect(s.roll).toHaveBeenCalledTimes(2);
    expect(s.kind).not.toBe('dart');
    fireEvent.keyDown(window, { key: 'f' });
    expect(s.kind).toBe('dart');
  });

  it('shows the ship picker or the gun by your ship, never both', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ atPod: true, armed: true })));
    expect(screen.queryByTestId('fire')).toBeNull();
    expect(screen.getByTestId('pod-ship')).toBeDefined();
    act(() => s.onStatus(status({ atPod: true, armed: true, crabs: 2 })));
    expect(screen.getByTestId('fire')).toBeDefined();
    expect(screen.queryByTestId('pod-ship')).toBeNull();
  });

  it('fires with Space while the gun is out, and acts with it everywhere else', async () => {
    const s = await mount();
    fireEvent.keyDown(window, { key: ' ' });
    expect(s.acts).toBe(1);
    expect(s.fire).toBe(false);
    s.armed = true;
    fireEvent.keyDown(window, { key: ' ' });
    expect(s.acts).toBe(1);
    expect(s.fire).toBe(true);
    fireEvent.keyUp(window, { key: ' ' });
    expect(s.fire).toBe(false);
    fireEvent.keyDown(window, { key: 'g' });
    expect(s.swaps).toBe(1);
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.blur(window);
    expect(s.fire).toBe(false);
  });

  it('takes a line away once there was time to read it', async () => {
    const s = await mount();
    vi.useFakeTimers();
    act(() => s.onStatus(status({ events: [{ type: 'say', text: 'Hangar clear.' }] })));
    act(() => vi.advanceTimersByTime(sayTime('Hangar clear.') + 10));
    vi.useRealTimers();
    expect(screen.queryByTestId('say')).toBeNull();
  });

  it('turns the thumb offset into walking, turning and running', () => {
    expect(walkOf(0, 0)).toEqual({ x: 0, y: 0, run: false });
    expect(walkOf(-28, 0).x).toBeCloseTo(-0.5);
    expect(walkOf(0, -200)).toEqual({ x: 0, y: 1, run: true });
  });

  it('never selects text or opens the long-press menu', async () => {
    await mount();
    const root = screen.getByTestId('mothership-canvas').parentElement as HTMLElement;
    expect(root.style.userSelect).toBe('none');
    expect(fireEvent.contextMenu(root)).toBe(false);
  });

  it('reads keys as a stick, and names ships as the Space menu does', () => {
    expect(padOf(new Set(['w', 'd', 'shift']))).toEqual({ x: 1, y: 1, run: true });
    expect(padOf(new Set(['arrowdown', 'arrowleft']))).toEqual({ x: -1, y: -1, run: false });
    expect(shipName('saucer')).toMatch(/Saucer/);
  });

  it('lets you draw your light blade in the pirates’ ball room', async () => {
    const s = await mount();
    act(() => s.onStatus(status({ room: 'ballroom' })));
    const name = 'Draw your light blade';
    if (s.side === 'rebels') expect(screen.queryByRole('link', { name })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /pirate/i }));
    await waitFor(() => expect(FakeScene.made.at(-1)?.side).toBe('pirates'));
    act(() => FakeScene.made.at(-1)?.onStatus(status({ room: 'ballroom' })));
    expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(
      '/geometry-field/blade?place=ball',
    );
  });
});
