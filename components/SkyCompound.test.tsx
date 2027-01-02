import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CompoundOpts, CompoundStatus } from '@/components/sky-compound/scene';
import { type Card, ROOMS } from '@/lib/art/sky-company';
import { LOOKS } from '@/lib/art/sky-models';

let status: CompoundStatus;
class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  pad = { x: 0, y: 0, run: false };
  words = '';
  garden = { dials: {} as Record<string, number> };
  onStatus: (s: CompoundStatus) => void = () => {};
  onPlan: (at: [number, number][]) => void = () => {};
  onMusic: () => void = () => {};
  moves: (dt: number) => unknown = () => null;
  now = () => status;
  go = vi.fn();
  show = vi.fn();
  face = vi.fn();
  turnTo = vi.fn();
  hold = vi.fn();
  tap = vi.fn();
  touch = vi.fn();
  push = vi.fn();
  rest = vi.fn();
  step = vi.fn();
  roll = vi.fn();
  hang = vi.fn<(c: readonly Card[]) => void>();
  turnHead = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor(
    _canvas: HTMLCanvasElement,
    readonly opts: CompoundOpts,
  ) {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/sky-compound/scene', () => ({ CompoundScene: FakeScene }));

const music = vi.hoisted(() => ({
  start: vi.fn(),
  hear: vi.fn(),
  rest: vi.fn(),
  dispose: vi.fn(),
  moves: vi.fn(() => [1, 0, 0]),
}));
vi.mock('@/components/sky-compound/music', () => ({
  AtRest: class {
    start = music.start;
    hear = music.hear;
    rest = music.rest;
    dispose = music.dispose;
    moves = music.moves;
  },
}));

import SkyCompound from './SkyCompound';

const mine = {
  id: 'mine',
  ring: 'city',
  cluster: 'Marketing',
  kind: 'step',
  title: 'Print the stickers',
  body: 'Only where the shop agrees.',
  url: null,
  done: false,
  position: null,
};
const api = vi.fn<(url: string, init?: RequestInit) => Promise<unknown>>();
const signedIn = (ok = true) =>
  api.mockImplementation(async (_url, init) => ({
    ok: init ? ok : true,
    json: async () => (init ? {} : [mine]),
  }));

const mount = async () => {
  render(<SkyCompound />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  return FakeScene.made[0];
};
const show = (s: FakeScene, o: Partial<CompoundStatus> = {}) =>
  act(async () => {
    status = { at: 'above', near: null, view: 'table', zone: 0, way: 0, picked: null, ...o };
    s.onStatus(status);
  });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  api.mockReset().mockResolvedValue({ ok: false, json: async () => ({}) });
  vi.stubGlobal('fetch', api);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

describe('the Sky Maps compound', () => {
  it('opens above the plan, with a name to touch for every room', async () => {
    const s = await mount();
    expect(screen.getByRole('status').textContent).toBe('To the compound');
    expect(s.opts.at).toBe('above');
    await show(s);
    expect(screen.queryByRole('status')).toBeNull();
    for (const r of ROOMS) press(r.name);
    expect(s.go.mock.calls.map(([i]) => i)).toEqual([...ROOMS.keys()]);
    act(() => s.onPlan(ROOMS.map(() => [0.5, 0.5])));
    expect(screen.getByRole('button', { name: 'Overview' }).style.transform).toContain('translate');
    press('Walk');
    expect(s.go).toHaveBeenLastCalledWith(null);
    cleanup();
    expect(s.dispose).toHaveBeenCalledOnce();
  });

  it('has the music room beside the loop: its dome and its name are the same door', async () => {
    const s = await mount();
    await show(s);
    const door = screen.getByRole('link', { name: 'Music' });
    expect(door.getAttribute('href')).toBe('/space-robots/music-room');
    const pressed = vi.fn((e: Event) => e.preventDefault());
    door.addEventListener('click', pressed);
    act(() => s.onMusic());
    expect(pressed).toHaveBeenCalledOnce();
    await show(s, { at: 2 });
    expect(screen.queryByRole('link', { name: 'Music' })).toBeNull();
    expect(() => s.onMusic()).not.toThrow();
  });

  it('plays softly from your first touch, softer where there is work, and ends with the page', async () => {
    const s = await mount();
    await show(s);
    expect(music.hear).toHaveBeenLastCalledWith(1);
    fireEvent.pointerDown(window);
    expect(music.start).toHaveBeenCalled();
    expect(s.moves(0.1)).toEqual([1, 0, 0]);
    await show(s, { at: 2 });
    expect(music.hear).toHaveBeenLastCalledWith(0.5);
    await show(s, { at: null, near: 0 });
    expect(music.hear).toHaveBeenLastCalledWith(1);
    fireEvent(document, new Event('visibilitychange'));
    expect(music.rest).toHaveBeenCalledWith(false);
    cleanup();
    expect(music.dispose).toHaveBeenCalled();
  });

  it('opens in the room in its address', async () => {
    window.history.replaceState(null, '', '/?room=design');
    expect((await mount()).opts.at).toBe(3);
  });

  it('shows every room, what it asks and the ways to look at its work', async () => {
    const s = await mount();
    for (const [i, r] of ROOMS.entries()) {
      await show(s, { at: i, near: i });
      expect(screen.getByRole('heading', { name: r.name })).toBeDefined();
      // In the big dome the name of the family stands there.
      expect(screen.getByText(r.id === 'design' ? 'Boxes' : r.ask)).toBeDefined();
      for (const name of LOOKS[r.id]) press(name);
      expect(s.turnTo).toHaveBeenLastCalledWith(LOOKS[r.id].length - 1);
    }
    press('On to People');
    expect(s.go).toHaveBeenLastCalledWith(1);
  });

  it('leads from Design to the six benches, its workshop', async () => {
    const s = await mount();
    await show(s, { at: 3 });
    expect(screen.getByRole('link', { name: 'Workshop' }).getAttribute('href')).toBe(
      '/space-robots/sky-lab',
    );
  });

  it('lets you change the visual language by hand', async () => {
    const s = await mount();
    await show(s, { at: 3, way: 5 });
    expect(screen.getByText('Turning cards')).toBeDefined();
    press('Change it');
    fireEvent.change(screen.getByLabelText('Tiles to Bubbles'), { target: { value: '1' } });
    expect(s.garden.dials).toEqual({ round: 1, warmth: 0.5, glow: 0.5 });
    press('Change it');
    expect(screen.queryByLabelText('Tiles to Bubbles')).toBeNull();
  });

  it('shows the sentence you write as it would be seen', async () => {
    const s = await mount();
    await show(s, { at: 5 });
    fireEvent.change(screen.getByLabelText('Your first sentence'), {
      target: { value: 'Come along' },
    });
    expect(s.words).toBe('Come along');
  });

  it('says who works there', async () => {
    const s = await mount();
    await show(s, { at: 0 });
    press('Team');
    expect(s.show).toHaveBeenCalledWith('team');
    await show(s, { at: 0, view: 'team' });
    expect(screen.getByLabelText('Team').textContent).toContain('Orchestrator.');
  });

  it('opens a card with its source', async () => {
    const s = await mount();
    await show(s, { at: 2, view: 'wall' });
    press(/^Ideas/);
    expect(s.face).toHaveBeenCalledWith(1);
    await show(s, { at: 2, view: 'wall', picked: 'competition-0' });
    expect(screen.getByRole('heading', { name: 'Timeleft: dinner with strangers' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Open the source' }).getAttribute('href')).toContain(
      'fortune.com',
    );
    press('Hang it back');
    expect(s.hold).toHaveBeenCalledWith(null);
  });
});

describe('your own thoughts', () => {
  it('need you to be signed in', async () => {
    const s = await mount();
    await show(s, { at: 1 });
    press('Add a thought');
    expect(screen.getByRole('link', { name: 'Sign in' }).getAttribute('href')).toBe('/login');
  });

  it('hang in their room, and a step can be done', async () => {
    signedIn();
    const s = await mount();
    await waitFor(() => expect(s.hang.mock.lastCall?.[0][0].title).toBe('Print the stickers'));
    await show(s, { at: 5, view: 'wall', zone: 3, picked: 'mine' });
    await act(async () => press('Done'));
    expect(api).toHaveBeenLastCalledWith(
      '/api/brain/mine',
      expect.objectContaining({ method: 'PATCH', body: '{"done":true}' }),
    );
    expect(s.hang.mock.lastCall?.[0].some((c) => c.own)).toBe(false);
  });

  it('come back when it could not be kept as done', async () => {
    signedIn(false);
    const s = await mount();
    await waitFor(() => expect(s.hang.mock.lastCall?.[0][0].own).toBe(true));
    await show(s, { at: 5, view: 'wall', zone: 3, picked: 'mine' });
    await act(async () => press('Done'));
    expect(s.hang.mock.lastCall?.[0][0].own).toBe(true);
  });

  it('are kept in the Brain under the name of the room', async () => {
    signedIn();
    const s = await mount();
    await show(s, { at: 3, view: 'wall', zone: 1 });
    press('Add a thought');
    fireEvent.change(screen.getByLabelText('Your thought'), {
      target: { value: 'Make the ring slower. It is calm then.' },
    });
    await act(async () => press('Keep it'));
    const sent = api.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(JSON.parse(String(sent?.[1]?.body)).items[0]).toMatchObject({
      cluster: 'Design',
      kind: 'idea',
      title: 'Make the ring slower.',
      body: 'Make the ring slower. It is calm then.',
    });
    expect(screen.queryByLabelText('Your thought')).toBeNull();
  });

  it('are not lost when they cannot be kept', async () => {
    signedIn(false);
    const s = await mount();
    await show(s, { at: 3, view: 'wall' });
    press('Add a thought');
    fireEvent.change(screen.getByLabelText('Your thought'), { target: { value: 'Slower' } });
    await act(async () => press('Keep it'));
    expect(screen.getByRole('alert').textContent).toContain('still here');
    expect((screen.getByLabelText('Your thought') as HTMLTextAreaElement).value).toBe('Slower');
  });
});

describe('by hand and by key', () => {
  it('a touch takes, a drag moves', async () => {
    const s = await mount();
    const canvas = screen.getByTestId('compound-canvas');
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 400));
    const drag = (id: number, x: number) => {
      fireEvent.pointerDown(canvas, { pointerId: id, clientX: 100, clientY: 200 });
      fireEvent.pointerMove(canvas, { pointerId: 99, clientX: 0, clientY: 0 });
      fireEvent.pointerMove(canvas, { pointerId: id, clientX: x, clientY: 200 });
      fireEvent.pointerUp(canvas, { pointerId: id, clientX: x, clientY: 200 });
    };
    await show(s, { at: 2, view: 'wall' });
    drag(1, 102);
    expect(s.tap).toHaveBeenCalledOnce();
    drag(2, 150);
    expect(s.tap).toHaveBeenCalledOnce();
    expect(s.push).toHaveBeenLastCalledWith(50, 0);
    expect(s.rest).toHaveBeenCalledOnce();
    await show(s, { at: null });
    drag(3, 150);
    expect(s.turnHead).toHaveBeenCalledWith(50, 0);
  });

  it('works by key too', async () => {
    const s = await mount();
    await show(s, { at: null, near: 4 });
    press('Work in Product');
    for (const key of ['Enter', 'r', 'w']) fireEvent.keyDown(window, { key });
    expect(s.go.mock.calls).toEqual([[4], [4]]);
    expect(s.roll).toHaveBeenCalledOnce();
    expect(s.pad.y).toBe(1);
    fireEvent.blur(window);
    expect(s.pad.y).toBe(0);
    await show(s, { at: 4, picked: 'step-1' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(s.step).toHaveBeenCalledWith(1, 5);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(s.hold).toHaveBeenCalledWith(null);
    await show(s, { at: 4 });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(s.go).toHaveBeenLastCalledWith('above');
  });

  it('says so when it cannot be drawn', async () => {
    FakeScene.broken = true;
    render(<SkyCompound />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
