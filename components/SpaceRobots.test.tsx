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
  const press = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }));

  it('asks for your ride first, then where you start', () => {
    render(<Roam />);
    expect(screen.getByRole('heading').textContent).toBe('Choose your ride');
    expect(hrefs()).toEqual(['/robot-builder', '/fights', '/space-robots']);
    press(/^Seahorse/);
    expect(screen.getByRole('heading').textContent).toBe('Choose where you start');
    expect(screen.getByText('Seahorse')).toBeTruthy();
    expect(hrefs()).toHaveLength(11);
    expect(hrefs()).toContain('/space-robots/ride?on=seahorse&from=oasis');
    expect(hrefs()).toContain('/space-robots/ride?on=seahorse&from=post');
  });

  it('lets you change your ride before you go', () => {
    render(<Roam />);
    press(/^Lizard/);
    press('Change ride');
    press(/^Your ship/);
    expect(hrefs()[0]).toBe('/space-robots/ride?on=ship&from=dunes');
  });

  it('keeps the places with a page of their own', () => {
    render(<Roam />);
    press('Other places');
    expect(hrefs()).toEqual([
      '/geometry-field/ride',
      '/hover-bike',
      '/petit-velo',
      '/geometry-field/megalodon',
      '/space-play',
      '/space-play?mars=fly',
      '/rebel-town',
      '/pirate-town',
      '/pirate-outpost',
      '/neon-street',
      '/geometry-field/mothership',
      '/space-robots/jazz-cellar',
      '/space-robots/commune/hall',
      '/space-robots/commune/works',
      '/space-robots/commune/pit',
      '/space-robots/biker-bar',
      '/space-robots/mafia-restaurant',
      '/jacks-lake/yoga',
      '/jacks-lake/platform',
    ]);
    press('Back');
    expect(screen.getByRole('heading').textContent).toBe('Choose your ride');
  });

  it('has the two races on Mars, each straight to the choice of its ride', () => {
    render(<Roam />);
    press('Races');
    expect(screen.getByRole('heading').textContent).toBe('Race on Mars');
    expect(hrefs()).toEqual(['/space-play?mars=rally', '/space-play?mars=canyon']);
    press('Back');
    expect(screen.getByRole('heading').textContent).toBe('Choose your ride');
  });

  it('opens on the races when you come back to them', () => {
    window.history.replaceState(null, '', '/space-robots/roam?show=races');
    render(<Roam />);
    expect(screen.getByRole('heading').textContent).toBe('Race on Mars');
    window.history.replaceState(null, '', '/');
  });

  it('goes along the pictures with the arrow keys, not the links above them', () => {
    render(<Roam />);
    fireEvent.keyDown(screen.getByRole('main'), { key: 'ArrowRight' });
    fireEvent.keyDown(screen.getByRole('main'), { key: 'ArrowRight' });
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/^Petit Vélo/);
  });
});
