import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { StorySave } from '@/lib/story-save';

const story = vi.hoisted(() => ({ here: null as unknown, there: null as unknown }));
vi.mock('@/lib/story-save', () => ({
  loadStory: () => story.here,
  meetStory: async () => ({ save: story.there, account: false }),
}));

import SpaceRobots, { Roam } from './SpaceRobots';

const save = (step: StorySave['step']): StorySave => ({ step, run: 1 });
const hrefs = () => screen.getAllByRole('link').map((l) => l.getAttribute('href'));

beforeEach(() => {
  story.here = null;
  story.there = null;
});
afterEach(cleanup);

describe('the main menu', () => {
  it('offers the story first, then free roam', async () => {
    render(<SpaceRobots />);
    expect(screen.getByRole('heading', { name: 'Space Robots' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Story mode' })).toBeDefined();
    expect(hrefs()).toEqual(['/story?play=1', '/space-robots/roam', '/story']);
    await waitFor(() => expect(screen.getByRole('link', { name: 'Sign in' })).toBeDefined());
  });

  it('goes on with the story you began, and says where you are', async () => {
    story.here = save('camp');
    story.there = save('boss');
    render(<SpaceRobots />);
    // The account's save is further on than this device's.
    const go = await screen.findByRole('link', { name: 'Continue the story The Boss' });
    expect(go.getAttribute('href')).toBe('/story?play=1');
    expect(screen.getByRole('link', { name: 'Start over or sign in' })).toBeDefined();
  });

  it('is walked with the arrow keys', () => {
    render(<SpaceRobots />);
    const menu = screen.getByRole('main');
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement?.textContent).toBe('Story mode');
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement?.textContent).toBe('Free roam');
    fireEvent.keyDown(menu, { key: 'ArrowUp' });
    expect(document.activeElement?.textContent).toBe('Story mode');
  });
});

describe('free roam', () => {
  it('opens every place, and leads to your robot, the fights and back', () => {
    render(<Roam />);
    expect(hrefs()).toEqual([
      '/robot-builder',
      '/fights',
      '/space-robots',
      '/geometry-field/ride',
      '/hover-bike',
      '/petit-velo',
      '/geometry-field/megalodon',
      '/space-play',
      '/rebel-town',
      '/pirate-town',
      '/pirate-outpost',
      '/geometry-field/mothership',
    ]);
  });

  it('goes along the pictures with the arrow keys, not the links above them', () => {
    render(<Roam />);
    fireEvent.keyDown(screen.getByRole('main'), { key: 'ArrowRight' });
    fireEvent.keyDown(screen.getByRole('main'), { key: 'ArrowRight' });
    expect(document.activeElement?.getAttribute('href')).toBe('/hover-bike');
  });
});
