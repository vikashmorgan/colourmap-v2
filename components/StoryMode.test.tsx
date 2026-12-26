import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Answer, Step } from '@/lib/art/story';

const parts = vi.hoisted(() => ({
  start: vi.fn(),
  dispose: vi.fn(),
  desert: null as null | {
    step: Step;
    onStep: (s: Step) => void;
    onAnswer: (a: Answer) => void;
    onEnd: () => void;
  },
  down: () => {},
}));
vi.mock('./story/score', () => ({
  Score: class {
    start = parts.start;
    dispose = parts.dispose;
  },
}));
vi.mock('./story/StoryFight', () => ({
  default: ({ onDown }: { onDown: () => void }) => {
    parts.down = onDown;
    return <p>fight</p>;
  },
}));
vi.mock('./story/StoryDesert', () => ({
  default: (p: NonNullable<typeof parts.desert>) => {
    parts.desert = p;
    return <p>desert {p.step}</p>;
  },
}));
const net = vi.hoisted(() => ({ meet: null as unknown, account: false }));
vi.mock('@/lib/story-save', async (original) => {
  const real = await original<typeof import('@/lib/story-save')>();
  return {
    ...real,
    meetStory: async () => ({ save: net.meet ?? real.loadStory(), account: net.account }),
  };
});

import { loadStory, STORY_KEY } from '@/lib/story-save';
import StoryMode from './StoryMode';

const settle = () => act(async () => {});
const saved = (o: object) => localStorage.setItem(STORY_KEY, JSON.stringify(o));

beforeEach(() => {
  localStorage.clear();
  Object.assign(net, { meet: null, account: false });
  parts.start.mockClear();
});
afterEach(cleanup);

describe('story mode', () => {
  it('begins with the fight, goes down in light, and keeps every step to the end', async () => {
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Begin' }));
    expect(screen.getByText('fight')).toBeTruthy();
    expect(parts.start).toHaveBeenCalled();
    act(() => parts.down());
    expect(screen.getByText('desert crash')).toBeTruthy();
    expect(loadStory()?.step).toBe('crash');
    await waitFor(() => expect(screen.getByTestId('light').style.opacity).toBe('0'));
    fireEvent.transitionEnd(screen.getByTestId('light'));
    expect(screen.queryByTestId('light')).toBeNull();
    act(() => parts.desert?.onStep('chief'));
    // Beginning an earlier step again does not lose the later one.
    act(() => parts.desert?.onStep('walk'));
    expect(loadStory()?.step).toBe('chief');
    act(() => parts.desert?.onAnswer('neither'));
    act(() => parts.desert?.onStep('end'));
    act(() => parts.desert?.onEnd());
    expect(screen.getByRole('heading', { name: 'To be continued' })).toBeTruthy();
    expect(loadStory()).toMatchObject({ step: 'end', who: 'neither' });
  });

  it('goes on where you were, by name', async () => {
    saved({ step: 'ambush', run: 1 });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The lizard men/ }));
    expect(screen.getByText('desert ambush')).toBeTruthy();
    expect(screen.queryByTestId('light')).toBeNull();
  });

  it('starts over as a new story', async () => {
    saved({ step: 'gap', run: 1 });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByText('fight')).toBeTruthy();
    expect(loadStory()?.step).toBe('fight');
    expect(loadStory()?.run).toBeGreaterThan(1);
  });

  it('shows the end again to whoever has been there', async () => {
    saved({ step: 'end', run: 1 });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The outpost/ }));
    expect(screen.getByRole('heading', { name: 'To be continued' })).toBeTruthy();
  });

  it('asks for Google once, comes back here, and says when it failed', async () => {
    render(<StoryMode error />);
    await settle();
    const form = screen.getByRole('button', { name: 'Continue with Google' }).closest('form');
    expect(form?.getAttribute('action')).toBe('/login/google');
    expect(new FormData(form as HTMLFormElement).get('next')).toBe('/story');
    expect(screen.getByRole('alert').textContent).toContain('did not work');
  });

  it('picks up the account’s story, and does not ask again', async () => {
    Object.assign(net, { meet: { step: 'chief', run: 9 }, account: true });
    render(<StoryMode />);
    expect(await screen.findByRole('button', { name: /^Continue ?The chief/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Continue with Google' })).toBeNull();
    expect(screen.getByText(/Signed in/)).toBeTruthy();
  });
});
