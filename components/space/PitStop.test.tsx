import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { asItCame } from '@/lib/art/bike-tune';
import { ASKS, WORDS } from '@/lib/art/race-teams';
import PitStop, { type PitStopProps } from './PitStop';

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'performance',
      'setTimeout',
      'clearTimeout',
    ],
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function stop(over: Partial<PitStopProps> = {}) {
  const props = {
    team: 'miners' as const,
    first: false,
    tune: asItCame(),
    mouth: () => ({ x: 100, y: 100, r: 20 }),
    onTune: vi.fn(),
    onLook: vi.fn(),
    onGo: vi.fn(),
    ...over,
  };
  render(<PitStop {...props} />);
  return props;
}
/** In short steps: the page draws itself anew between them, as it does. */
const wait = (secs: number) => {
  for (let t = 0; t < secs; t += 0.5) act(() => void vi.advanceTimersByTime(500));
};
const button = (name: string | RegExp) => screen.getByRole('button', { name });
/** Heard to the end, then answered. */
function ask(id: keyof typeof ASKS) {
  wait(20);
  fireEvent.click(button(new RegExp(ASKS[id].text)), { detail: 0 });
  wait(2);
}

describe('the stop at your team', () => {
  it('is told how you stand, and asks what you want', () => {
    const { onLook } = stop();
    wait(2.5);
    expect(screen.getByTestId('line').textContent).toContain(WORDS.miners.behind.slice(0, 12));
    expect(onLook).toHaveBeenCalledWith('talk');
    wait(20);
    for (const { text } of Object.values(ASKS)) expect(button(new RegExp(text))).toBeTruthy();
    expect(onLook).toHaveBeenLastCalledWith('choose');
  });

  it('does what you ask, says what it costs, and leaves you the levers', () => {
    const { onTune, onLook, onGo } = stop();
    ask('turns');
    expect(onTune).toHaveBeenLastCalledWith({ line: 1, flame: 0, weight: 0 });
    expect(screen.getByTestId('line').textContent).toContain('less speed');
    wait(20);
    expect(onLook).toHaveBeenLastCalledWith('levers');
    const line = screen.getByRole('slider', { name: 'Speed or turns' }) as HTMLInputElement;
    expect(line.value).toBe('1');
    expect(document.activeElement).toBe(line);
    fireEvent.click(button('Speed or turns: more turns'), { detail: 0 });
    expect(onTune).toHaveBeenLastCalledWith({ line: 2, flame: 0, weight: 0 });
    expect((button('Speed or turns: more turns') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByRole('slider', { name: 'Weight' }), { target: { value: '-1' } });
    expect(onTune).toHaveBeenLastCalledWith({ line: 2, flame: 0, weight: -1 });
    expect(onGo).not.toHaveBeenCalled();
    fireEvent.click(button('Back to the race'), { detail: 0 });
    expect(onGo).toHaveBeenCalledOnce();
  });

  it('goes straight on when you leave it as it is', () => {
    const { onTune, onGo } = stop();
    ask('leave');
    expect(onGo).toHaveBeenCalledOnce();
    expect(onTune).not.toHaveBeenCalled();
  });

  it('is worked by the keyboard, and only Escape reaches the game', () => {
    const { onGo } = stop();
    ask('speed');
    wait(20);
    const heard = vi.fn();
    window.addEventListener('keydown', heard);
    const [line, flame, weight] = screen.getAllByRole('slider');
    fireEvent.keyDown(line, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(flame);
    fireEvent.keyDown(flame, { key: 'ArrowUp' });
    fireEvent.keyDown(line, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(weight);
    expect(heard).not.toHaveBeenCalled();
    fireEvent.keyDown(weight, { key: 'Escape' });
    expect(heard).toHaveBeenCalledOnce();
    fireEvent.keyDown(weight, { key: 'Enter' });
    expect(onGo).toHaveBeenCalledOnce();
    window.removeEventListener('keydown', heard);
  });
});
