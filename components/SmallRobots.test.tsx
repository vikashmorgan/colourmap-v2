import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const made: Record<'setRobot' | 'setWalk' | 'setFocus', ReturnType<typeof vi.fn>>[] = [];
vi.mock('@/components/small-robots/bench-scene', () => ({
  BenchScene: class {
    setRobot = vi.fn();
    setWalk = vi.fn();
    setFocus = vi.fn();
    resize = vi.fn();
    dispose = vi.fn();
    constructor() {
      made.push(this);
    }
  },
}));

import { clearMine, helperNow, loadHelper, SMALL_ROBOTS } from '@/lib/art/small-robots';
import SmallRobots, { PIT_HREF } from './SmallRobots';

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const tab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));
const bench = async () => {
  render(<SmallRobots />);
  await waitFor(() => expect(made).toHaveLength(1));
  return made[0];
};

beforeEach(() => {
  made.length = 0;
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('the bench of the small robots', () => {
  it('shows the ten you find, and puts one on the plate', async () => {
    const s = await bench();
    for (const r of SMALL_ROBOTS)
      expect(screen.getByRole('button', { name: r.name })).toBeDefined();
    press('Soot');
    expect(s.setRobot).toHaveBeenLastCalledWith({ ...SMALL_ROBOTS[3].build, place: 'mars' });
    expect(screen.getByRole('heading', { name: 'Soot' })).toBeDefined();
    expect(loadHelper().build).toEqual(SMALL_ROBOTS[3].build);
  });

  it('mixes parts and paint into one of your own, and keeps it', async () => {
    const s = await bench();
    tab('Head');
    expect(s.setFocus).toHaveBeenLastCalledWith('head');
    press('Radio');
    tab('Hat');
    press('Big mine helmet');
    tab('Back');
    expect(s.setFocus).toHaveBeenLastCalledWith('back');
    press('Ore basket');
    tab('Paint');
    press('Green');
    tab('Second');
    fireEvent.change(screen.getByLabelText('Second paint: mix your own'), {
      target: { value: '#123456' },
    });
    expect(screen.getByRole('heading', { name: 'Your own' })).toBeDefined();
    expect(loadHelper().build).toMatchObject({
      head: 'radio',
      hat: 'helmet',
      pack: 'ore',
      main: '#5d7a68',
      second: '#123456',
    });
  });

  it('shows a walk as you choose it, and stands still again', async () => {
    const s = await bench();
    tab('Walk');
    press('Low crawl');
    expect(s.setWalk).toHaveBeenLastCalledWith(true);
    expect(screen.getByText('Creeps, stops, looks up')).toBeDefined();
    press('Walk');
    expect(s.setWalk).toHaveBeenLastCalledWith(false);
  });

  it('sends you to the mine first, and lets it come along after', async () => {
    await bench();
    expect(screen.getByRole('link', { name: 'To the mine' }).getAttribute('href')).toBe(PIT_HREF);
    expect(screen.queryByRole('button', { name: 'Comes with you' })).toBeNull();
    cleanup();
    clearMine();
    render(<SmallRobots />);
    const along = screen.getByRole('button', { name: 'Comes with you' });
    expect(along.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(along);
    expect(helperNow()).toBeNull();
    fireEvent.click(along);
    expect(helperNow()).not.toBeNull();
  });

  it('surprises you, changes the place, and says when nothing is kept', async () => {
    const s = await bench();
    tab('Place');
    press('Evening on Mars');
    expect(s.setRobot).toHaveBeenLastCalledWith(expect.objectContaining({ place: 'evening' }));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    press('Surprise me');
    expect(s.setRobot).toHaveBeenLastCalledWith(expect.objectContaining({ place: 'evening' }));
    expect(screen.getByRole('status').textContent).toContain('does not keep');
  });
});
