import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MothershipStatus } from '@/components/mothership/scene';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

class FakeScene {
  static made: FakeScene[] = [];
  kind: string;
  side: string;
  pad = { x: 0, y: 0, run: false };
  onStatus: (s: MothershipStatus) => void = () => {};
  acts = 0;
  disposed = false;
  constructor(_c: HTMLCanvasElement, opts: { side: string; ship: string }) {
    this.kind = opts.ship;
    this.side = opts.side;
    FakeScene.made.push(this);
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
    return { atPod: true };
  }
  resize() {}
  dispose() {
    this.disposed = true;
  }
}
vi.mock('@/components/mothership/scene', () => ({ MothershipScene: FakeScene }));

import Mothership, { padOf, shipName, walkOf } from './Mothership';

const status = (o: Partial<MothershipStatus> = {}): MothershipStatus => ({
  room: 'hangar',
  action: null,
  atPod: false,
  launching: false,
  events: [],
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
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('Mothership', () => {
  it('names the room you are in', async () => {
    const s = await mount();
    expect(screen.getByTestId('room').textContent).toBe('Main hangar');
    act(() => s.onStatus(status({ room: 'temple' })));
    expect(screen.getByTestId('room').textContent).toBe('Temple');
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
});
