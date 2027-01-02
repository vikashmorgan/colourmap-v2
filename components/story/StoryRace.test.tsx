import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RaceStatus } from './rebels/race-scene';

const base: RaceStatus = {
  phase: 'ride',
  count: 0,
  place: 3,
  riders: 5,
  along: 0.4,
  speed: 128,
  ready: true,
  back: null,
};
class FakeRace {
  static made: FakeRace[] = [];
  static broken = false;
  pad = { x: 0, y: 0 };
  onRace: (s: RaceStatus) => void = () => {};
  onTale: (e: object) => void = () => {};
  onEvents: (e: object[]) => void = () => {};
  onRun: (b: object, gas: number) => void = () => {};
  leap = vi.fn();
  fire = vi.fn();
  skip = vi.fn();
  start = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  now = () => ({ ...base, phase: 'film' as const });
  constructor(
    _c: HTMLCanvasElement,
    readonly opts: object,
  ) {
    if (FakeRace.broken) throw new Error('no WebGL');
    FakeRace.made.push(this);
  }
}
vi.mock('./rebels/race-scene', () => ({ RaceScene: FakeRace }));
vi.mock('@/components/ride/world', () => ({ rideWorld: () => ({}) }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));

import StoryRace from './StoryRace';

const calls = { onEnd: vi.fn(), onLeave: vi.fn() };
async function mount() {
  render(<StoryRace tune="fast" {...calls} />);
  await waitFor(() => expect(FakeRace.made).toHaveLength(1));
  await screen.findByRole('button', { name: 'Skip' });
  return FakeRace.made[0];
}
const show = (s: FakeRace, o: Partial<RaceStatus> = {}) => act(() => s.onRace({ ...base, ...o }));

beforeEach(() => {
  FakeRace.made = [];
  FakeRace.broken = false;
  for (const c of Object.values(calls)) c.mockClear();
});
afterEach(cleanup);

describe('the bikers’ race, on the page', () => {
  it('rides another race when it is given one, under its own words', async () => {
    const make = vi.fn((c: HTMLCanvasElement, world: object) => new FakeRace(c, { world }));
    render(
      <StoryRace tune="steady" {...calls} race={async () => make as never} line="Over the river" />,
    );
    expect(screen.getByText('Over the river')).toBeTruthy();
    await screen.findByRole('button', { name: 'Skip' });
    expect(make.mock.calls[0].slice(1)).toEqual([{}, 'steady']);
  });

  it('rides the bike he built, begins with a film, and counts', async () => {
    const s = await mount();
    expect(s.opts).toMatchObject({ tune: 'fast' });
    expect(s.start).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(s.skip).toHaveBeenCalledTimes(2);
    show(s, { phase: 'count', count: 2 });
    expect(screen.getByTestId('big-word').textContent).toBe('2');
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();
  });

  it('shows your place, how fast, and how far', async () => {
    const s = await mount();
    show(s);
    expect(screen.getByTestId('place').textContent).toBe('3rd of 5');
    expect(screen.getByText('128 km/h')).toBeTruthy();
    expect(screen.getByRole('meter', { name: 'How far you are' }).getAttribute('value')).toBe(
      '0.4',
    );
  });

  it('steers with thumb and keys, boosts and leaps', async () => {
    const s = await mount();
    show(s);
    fireEvent.keyDown(window, { key: 'w', code: 'KeyW' });
    fireEvent.keyDown(window, { key: 'd', code: 'KeyD' });
    expect(s.pad).toEqual({ x: 1, y: 1 });
    fireEvent.keyUp(window, { key: 'd', code: 'KeyD' });
    expect(s.pad).toEqual({ x: 0, y: 1 });
    fireEvent.blur(window);
    expect(s.pad).toEqual({ x: 0, y: 0 });
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    fireEvent.keyDown(window, { key: 'Shift', code: 'ShiftLeft' });
    fireEvent.click(screen.getByRole('button', { name: 'Leap' }));
    fireEvent.click(screen.getByTestId('boost'));
    expect(s.leap).toHaveBeenCalledTimes(2);
    expect(s.fire).toHaveBeenCalledTimes(2);
    show(s, { ready: false });
    expect((screen.getByTestId('boost') as HTMLButtonElement).disabled).toBe(true);
  });

  it('names what you pass, and points back to the line', async () => {
    const s = await mount();
    show(s);
    act(() => s.onTale({ type: 'mark', id: 'lake', name: 'The crocodile’s lake' }));
    expect(screen.getByTestId('line').textContent).toBe('The crocodile’s lake');
    show(s, { back: 1 });
    expect(screen.getByTestId('line').textContent).toBe('The line is over there');
  });

  it('writes your place up at home, and tells the story', async () => {
    const s = await mount();
    show(s, { phase: 'home', place: 1 });
    expect(screen.getByTestId('big-word').textContent).toBe('1st');
    act(() => s.onTale({ type: 'over', place: 1 }));
    expect(calls.onEnd).toHaveBeenCalledWith(1);
  });

  it('can be left, and says so when there is no WebGL', async () => {
    const s = await mount();
    show(s);
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(calls.onLeave).toHaveBeenCalled();
    cleanup();
    expect(s.dispose).toHaveBeenCalled();
    FakeRace.broken = true;
    render(<StoryRace tune="steady" {...calls} />);
    expect((await screen.findByRole('alert')).textContent).toContain('WebGL');
  });
});
