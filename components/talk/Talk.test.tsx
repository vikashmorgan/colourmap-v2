import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeyMap } from '@/components/keys/GameKeys';
import { standStill } from '@/lib/art/stand-still';
import { TEAM_BOXES } from '@/lib/art/talk-teams';
import Talk, { type TalkProps } from './Talk';

const ASK = [
  { id: 'arm', text: 'Take the arm.' },
  { id: 'gun', text: 'Take the gun.' },
  { id: 'kick', text: 'There’s a fourth thing.', cut: true as const },
];
let calm = false;
const onNext = vi.fn<() => void>();
const onPick = vi.fn<(id: string) => void>();
let props: TalkProps;
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const shown = () => document.querySelectorAll('[data-word][data-on]').length;
const answers = () => screen.queryAllByRole('button').filter((b) => b.textContent !== 'Go on');
const key = (k: string) => fireEvent.keyDown(document.body, { key: k });

beforeEach(() => {
  calm = false;
  onNext.mockClear();
  onPick.mockClear();
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: calm && q.includes('reduced') }));
  props = {
    line: { text: 'I take one. You choose.', who: 'Treads' },
    coat: '#74512f',
    mouth: () => ({ x: 300, y: 300, r: 40 }),
    onNext,
    onPick,
  };
});
afterEach(() => {
  cleanup();
  standStill(false);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('a team’s box', () => {
  it('is in the team’s own colours, with its sign by the name', () => {
    render(<Talk {...props} team="mafia" />);
    const talk = document.querySelector<HTMLElement>('[data-team]');
    expect(talk?.dataset.team).toBe('mafia');
    expect(talk?.style.getPropertyValue('--ink')).toBe(TEAM_BOXES.mafia.ink);
    expect(talk?.style.getPropertyValue('--sign')).toContain('/space-robots/teams/mafia.svg');
    expect(screen.getByTestId('line').textContent).toBe('TreadsI take one. You choose.');
  });

  it('is an iron plate for whoever has no team', () => {
    render(<Talk {...props} />);
    expect(document.querySelector('[data-team]')).toBeNull();
  });
});

describe('talking', () => {
  it('says word after word, and shows the rest before it goes on', () => {
    render(<Talk {...props} />);
    expect(screen.getByTestId('line').textContent).toBe('TreadsI take one. You choose.');
    expect(shown()).toBe(0);
    wait(400);
    expect(shown()).toBeGreaterThan(0);
    expect(shown()).toBeLessThan(5);
    fireEvent.pointerDown(screen.getByTestId('talk-next'));
    expect(shown()).toBe(5);
    expect(onNext).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Go on' }));
    key('Enter');
    key(' ');
    expect(onNext).toHaveBeenCalledTimes(3);
  });

  it('hangs the plate by his face, with no arrow on it', () => {
    render(<Talk {...props} />);
    wait(100);
    expect(document.querySelector('svg')).toBeNull();
    expect(screen.getByTestId('line').closest('[style*="translate"]')).toBeTruthy();
  });

  it('says his name once, until somebody else speaks', () => {
    const { rerender } = render(<Talk {...props} />);
    const name = (n: string) => screen.getByText(n).className;
    expect(name('Treads')).not.toBe('sr-only');
    rerender(<Talk {...props} line={{ text: 'Now.', who: 'Treads' }} />);
    expect(name('Treads')).toBe('sr-only');
    rerender(<Talk {...props} line={{ text: 'It’s real!', who: 'Magpie' }} />);
    expect(name('Magpie')).not.toBe('sr-only');
    rerender(<Talk {...props} line={null} />);
    expect(screen.queryByTestId('line')).toBeNull();
  });

  it('shows your answers once he has asked, and gives the one you tap after a moment', () => {
    render(<Talk {...props} choices={ASK} />);
    expect(answers()).toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'Go on' })).toBeNull();
    key('2');
    wait(4000);
    expect(answers()).toHaveLength(3);
    fireEvent.pointerDown(screen.getByTestId('talk-next'));
    expect(onNext).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Take the gun.' }), { button: 0 });
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Take the arm.' }), { button: 0 });
    expect(onPick).not.toHaveBeenCalled();
    wait(1500);
    expect(onPick.mock.calls).toEqual([['gun']]);
  });

  it('closes in the same moment with an answer that cuts', () => {
    render(<Talk {...props} choices={ASK} />);
    wait(4000);
    key('3');
    expect(onPick.mock.calls).toEqual([['kick']]);
  });

  it('is answered by the arrows and Enter, and the game never hears them', () => {
    const game = vi.fn();
    window.addEventListener('keydown', game);
    render(<Talk {...props} choices={ASK} />);
    wait(4000);
    key('ArrowDown');
    key('ArrowDown');
    key('ArrowUp');
    key('ArrowUp');
    expect(screen.getByRole('button', { name: ASK[2].text }).hasAttribute('data-hot')).toBe(true);
    key('Enter');
    expect(onPick.mock.calls).toEqual([['kick']]);
    expect(game).not.toHaveBeenCalled();
    key('x');
    fireEvent.keyDown(document.body, { key: '1', ctrlKey: true });
    expect(game).toHaveBeenCalledTimes(2);
    window.removeEventListener('keydown', game);
  });

  it('hears the keys the player has set, and leaves a button in focus to the browser', () => {
    calm = true;
    render(
      <>
        <KeyMap game="storyTown" />
        <Talk {...props} />
      </>,
    );
    fireEvent.keyDown(document.body, { code: 'Space', key: ' ' });
    expect(onNext).toHaveBeenCalledOnce();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Go on' }), {
      code: 'Enter',
      key: 'Enter',
    });
    expect(onNext).toHaveBeenCalledOnce();
  });

  it('stands still while the Keys page is open', () => {
    render(<Talk {...props} />);
    standStill(true);
    wait(5000);
    expect(shown()).toBe(0);
    key('Enter');
    expect(onNext).not.toHaveBeenCalled();
  });

  it('has everything there at once with reduced motion', () => {
    calm = true;
    render(<Talk {...props} choices={ASK} />);
    expect(shown()).toBe(5);
    key('1');
    expect(onPick.mock.calls).toEqual([['arm']]);
  });
});
