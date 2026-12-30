import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BarStep } from '@/lib/art/rebel-bar';
import type { Tune } from '@/lib/art/rebel-shop';
import type { LampStep } from '@/lib/art/red-lamp';
import { type Answer, DISH_LINES, type Step } from '@/lib/art/story';
import type { Fate } from '@/lib/art/toll-talk';
import type { CoverMount } from './CoverFight';
import type { FloatMount } from './JackFloat';
import type { LakeMount } from './JackLake';
import type { RebelPlace } from './story/StoryRebels';

const parts = vi.hoisted(() => ({
  start: vi.fn(),
  dispose: vi.fn(),
  desert: null as null | {
    step: Step;
    onStep: (s: Step) => void;
    onAnswer: (a: Answer) => void;
    onEnd: () => void;
    onLeave: () => void;
  },
  down: () => {},
  climb: null as null | CoverMount,
  lake: null as null | LakeMount,
  water: null as null | FloatMount,
  lamp: null as null | {
    step: LampStep;
    fate?: Fate;
    onStep: (s: LampStep) => void;
    onFate: (f: Fate) => void;
    onEnd: () => void;
  },
  race: null as null | { tune: Tune; onEnd: (place: number) => void; onLeave: () => void },
  rebels: null as null | {
    place: RebelPlace;
    onStep?: (s: BarStep) => void;
    onTune?: (t: Tune) => void;
    onEnd: () => void;
    onLeave: () => void;
  },
  outpost: null as null | { told?: Answer; onEnd: () => void; onLeave: () => void },
}));
vi.mock('./story/StoryOutpost', () => ({
  default: (p: NonNullable<typeof parts.outpost>) => {
    parts.outpost = p;
    return <p>outpost</p>;
  },
}));
vi.mock('./CoverFight', () => ({
  default: (p: CoverMount) => {
    parts.climb = p;
    return <p>climb {p.stage}</p>;
  },
}));
vi.mock('./JackFloat', () => ({
  default: (p: FloatMount) => {
    parts.water = p;
    return <p>water</p>;
  },
}));
vi.mock('./story/StoryLamp', () => ({
  default: (p: NonNullable<typeof parts.lamp>) => {
    parts.lamp = p;
    return <p>lamp {p.step}</p>;
  },
}));
vi.mock('./story/StoryRace', () => ({
  default: (p: NonNullable<typeof parts.race>) => {
    parts.race = p;
    return <p>race {p.tune}</p>;
  },
}));
vi.mock('./story/StoryRebels', () => ({
  default: (p: NonNullable<typeof parts.rebels>) => {
    parts.rebels = p;
    return <p>the {p.place.at}</p>;
  },
}));
vi.mock('./JackLake', () => ({
  default: (p: LakeMount) => {
    parts.lake = p;
    return <p>lake</p>;
  },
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
    meetStory: async () => ({ save: (await net.meet) ?? real.loadStory(), account: net.account }),
  };
});

import { loadStory, STORY_KEY } from '@/lib/story-save';
import StoryMode, { PATIENCE } from './StoryMode';
import { Narrator } from './story/narrator';

const settle = () => act(async () => {});
const saved = (o: object) => localStorage.setItem(STORY_KEY, JSON.stringify(o));

beforeEach(() => {
  localStorage.clear();
  Object.assign(net, { meet: null, account: false });
  parts.start.mockClear();
});
afterEach(cleanup);

describe('the narrator', () => {
  const heard = { calls: [] as string[] };
  beforeEach(() => {
    heard.calls = [];
    for (const what of ['start', 'read', 'hush', 'dispose'] as const)
      vi.spyOn(Narrator.prototype, what).mockImplementation(() => {
        heard.calls.push(what);
      });
  });
  afterEach(() => vi.restoreAllMocks());

  it('can be turned off on the first screen, and is remembered', async () => {
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Narrator on' }));
    expect(heard.calls).toEqual(['dispose']);
    expect(localStorage.getItem('story.narrator')).toBe('off');
    fireEvent.click(screen.getByRole('button', { name: 'Narrator off' }));
    expect(localStorage.getItem('story.narrator')).toBe('on');
  });

  it('starts with the story, reads the pages, and stops when you leave', async () => {
    saved({ step: 'tower', run: 1 });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue(?! with)/ }));
    expect(heard.calls).toEqual(['start', 'read']);
    fireEvent.click(screen.getByRole('button', { name: 'Go up the mountain' }));
    expect(heard.calls.at(-1)).toBe('hush');
    heard.calls = [];
    act(() => parts.climb?.onLeave?.());
    expect(heard.calls).toEqual(['hush']);
    fireEvent.keyDown(window, { key: 'a' });
    expect(heard.calls.at(-1)).toBe('start');
  });
});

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
    act(() => parts.desert?.onStep('outpost'));
    act(() => parts.desert?.onEnd());
    // The hidden outpost, where they have heard what you said.
    expect(screen.getByText('outpost')).toBeTruthy();
    expect(loadStory()?.step).toBe('outpost');
    expect(parts.outpost?.told).toBe('neither');
    act(() => parts.outpost?.onEnd());
    expect(loadStory()).toMatchObject({ step: 'tower', who: 'neither' });
    // The first mission, as the yellow robot, a save for every stretch.
    fireEvent.click(screen.getByRole('button', { name: 'Go up the mountain' }));
    expect(screen.getByText('climb 0')).toBeTruthy();
    expect(parts.climb?.who).toBe('yellow');
    expect(parts.climb?.heard).toBe(DISH_LINES);
    act(() => parts.climb?.onStage?.(1));
    expect(loadStory()?.step).toBe('bend');
    act(() => parts.climb?.onStage?.(4));
    expect(loadStory()?.step).toBe('top');
    act(() => parts.climb?.onDone?.());
    expect(loadStory()).toMatchObject({ step: 'lake', who: 'neither' });
    // The second mission: Jack has heard what you said, too.
    fireEvent.click(screen.getByRole('button', { name: 'Go to the lake' }));
    expect(screen.getByText('lake')).toBeTruthy();
    expect(parts.lake).toMatchObject({ who: 'yellow', told: 'neither' });
    act(() => parts.lake?.onDone?.());
    expect(loadStory()).toMatchObject({ step: 'guest', who: 'neither' });
    // The morning after, at his yoga, he sends you to the red lamp.
    expect(screen.getByText('water')).toBeTruthy();
    expect(parts.water?.talk?.some((l) => l.text.includes('damn Scavengers'))).toBe(true);
    act(() => parts.water?.onDone?.());
    expect(screen.getByText('lamp signs')).toBeTruthy();
    expect(loadStory()?.step).toBe('signs');
    act(() => parts.lamp?.onFate('saved'));
    act(() => parts.lamp?.onStep('yard'));
    expect(loadStory()).toMatchObject({ step: 'yard', who: 'neither', fate: 'saved' });
    act(() => parts.lamp?.onEnd());
    expect(loadStory()).toMatchObject({ step: 'rebels', fate: 'saved' });
    // The third mission: the bar, the shop, the race, the pit.
    fireEvent.click(screen.getByRole('button', { name: 'To the Rebel town' }));
    expect(screen.getByText('the bar')).toBeTruthy();
    expect(parts.rebels?.place).toEqual({ at: 'bar', step: 'rebels' });
    act(() => parts.rebels?.onStep?.('drinks'));
    expect(loadStory()?.step).toBe('drinks');
    expect(screen.getByText('the bar')).toBeTruthy();
    act(() => parts.rebels?.onEnd());
    expect(screen.getByText('the shop')).toBeTruthy();
    act(() => parts.rebels?.onTune?.('fast'));
    act(() => parts.rebels?.onEnd());
    expect(screen.getByText('race fast')).toBeTruthy();
    expect(loadStory()).toMatchObject({ step: 'lap', tune: 'fast', fate: 'saved' });
    act(() => parts.race?.onEnd(1));
    expect(parts.rebels?.place).toEqual({ at: 'pit', won: true });
    expect(loadStory()).toMatchObject({ step: 'pit', first: true, tune: 'fast' });
    act(() => parts.rebels?.onEnd());
    expect(screen.getByRole('heading', { name: 'To be continued' })).toBeTruthy();
    expect(loadStory()?.step).toBe('downed');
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
    // One tap is not enough to lose a story.
    expect(loadStory()?.step).toBe('gap');
    fireEvent.click(screen.getByRole('button', { name: 'Yes, from the very beginning' }));
    expect(screen.getByText('fight')).toBeTruthy();
    expect(loadStory()?.step).toBe('fight');
    expect(loadStory()?.run).toBeGreaterThan(1);
  });

  it('shows the end again to whoever has been there', async () => {
    saved({ step: 'downed', run: 1 });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?One of them/ }));
    expect(screen.getByRole('heading', { name: 'To be continued' })).toBeTruthy();
  });

  it('goes on among the bikers, with the bike he built and how you rode', async () => {
    saved({ step: 'drinks', run: 1 });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The shots/ }));
    expect(parts.rebels?.place).toEqual({ at: 'bar', step: 'drinks' });
    cleanup();
    saved({ step: 'pit', run: 1, first: false });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The pit/ }));
    expect(parts.rebels?.place).toEqual({ at: 'pit', won: false });
    act(() => parts.rebels?.onLeave());
    cleanup();
    // A race from an old save, without what he built: the firm one.
    saved({ step: 'lap', run: 1 });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The first race/ }));
    expect(screen.getByText('race steady')).toBeTruthy();
  });

  it('goes on in the middle of the station, with what you did on the way', async () => {
    saved({ step: 'mast', run: 1, fate: 'left' });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The roof/ }));
    expect(parts.lamp).toMatchObject({ step: 'mast', fate: 'left' });
  });

  it('leaves the desert for the first screen, and goes on at the same step', async () => {
    saved({ step: 'ambush', run: 1 });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The/ }));
    act(() => parts.desert?.onStep('chief'));
    act(() => parts.desert?.onLeave());
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The/ }));
    expect(screen.getByText('desert chief')).toBeTruthy();
  });

  it('leaves the mountain for the first screen, and goes on at the same stretch', async () => {
    saved({ step: 'ledge', run: 1 });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The Boxer/ }));
    expect(screen.getByText('climb 2')).toBeTruthy();
    act(() => parts.climb?.onStage?.(3));
    act(() => parts.climb?.onLeave?.());
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The Boss/ }));
    expect(screen.getByText('climb 3')).toBeTruthy();
  });

  it('takes whoever had won the tower on to the lake, and back there after leaving', async () => {
    saved({ step: 'done', run: 1 });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The house on the lake/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Go to the lake' }));
    act(() => parts.lake?.onLeave?.());
    expect(screen.getByRole('button', { name: /^Continue ?The house on the lake/ })).toBeTruthy();
  });

  it('leaves the outpost for the first screen, and goes on there', async () => {
    saved({ step: 'outpost', run: 1 });
    render(<StoryMode />);
    await settle();
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The hidden outpost/ }));
    act(() => parts.outpost?.onLeave());
    expect(screen.getByRole('button', { name: /^Continue ?The hidden outpost/ })).toBeTruthy();
  });

  it('shows one step to whoever only wants to see it, and leaves your own story alone', async () => {
    saved({ step: 'ambush', run: 7 });
    render(<StoryMode only="outpost" />);
    await settle();
    expect(screen.getByText('outpost')).toBeTruthy();
    act(() => parts.outpost?.onEnd());
    expect(screen.getByRole('button', { name: 'Go up the mountain' })).toBeTruthy();
    expect(loadStory()).toMatchObject({ step: 'ambush', run: 7 });
    cleanup();
    render(<StoryMode only="chief" />);
    await settle();
    act(() => parts.desert?.onAnswer('man'));
    act(() => parts.desert?.onLeave());
    // Back on the first screen it is your own story again.
    expect(loadStory()).toEqual({ step: 'ambush', run: 7 });
    fireEvent.click(screen.getByRole('button', { name: /^Continue ?The lizard men/ }));
    act(() => parts.desert?.onStep('chief'));
    expect(loadStory()).toMatchObject({ step: 'chief', run: 7 });
  });

  it('has free roam on its first screen', () => {
    render(<StoryMode />);
    expect(screen.getByRole('link', { name: 'Free roam' }).getAttribute('href')).toBe(
      '/space-robots/roam',
    );
  });

  it('plays at once when asked to: on from the save, or from the beginning', async () => {
    saved({ step: 'ambush', run: 1 });
    render(<StoryMode play />);
    await settle();
    expect(screen.getByText('desert ambush')).toBeTruthy();
    expect(parts.start).toHaveBeenCalled();
    act(() => parts.desert?.onLeave());
    expect(screen.getByRole('heading', { name: 'Story' })).toBeTruthy();
    cleanup();
    localStorage.clear();
    render(<StoryMode play />);
    await settle();
    expect(screen.getByText('fight')).toBeTruthy();
    cleanup();
    // What the account knows counts, on a device that has no save yet.
    localStorage.clear();
    Object.assign(net, { meet: { step: 'chief', run: 9 }, account: true });
    render(<StoryMode play />);
    await settle();
    expect(screen.getByText('desert chief')).toBeTruthy();
  });

  it('does not wait long for the account', async () => {
    vi.useFakeTimers();
    saved({ step: 'ambush', run: 1 });
    net.meet = new Promise(() => {});
    render(<StoryMode play />);
    await settle();
    expect(screen.queryByText('desert ambush')).toBeNull();
    act(() => vi.advanceTimersByTime(PATIENCE));
    expect(screen.getByText('desert ambush')).toBeTruthy();
    vi.useRealTimers();
  });

  it('asks for Google once, comes back here, and says when it failed', async () => {
    render(<StoryMode error />);
    await settle();
    expect(screen.getByRole('link', { name: 'Main menu' }).getAttribute('href')).toBe(
      '/space-robots',
    );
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
