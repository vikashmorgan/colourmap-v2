import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class FakeScene {
  static made: FakeScene[] = [];
  static broken = false;
  onOpen = () => {};
  turn = vi.fn();
  reset = vi.fn();
  resize = vi.fn();
  dispose = vi.fn();
  constructor() {
    if (FakeScene.broken) throw new Error('no WebGL');
    FakeScene.made.push(this);
  }
}
const music = vi.hoisted(() => ({ start: vi.fn(), hear: vi.fn(), dispose: vi.fn() }));
vi.mock('@/components/space/first-picture', () => import('@/components/space/first-picture.fake'));
vi.mock('@/components/lake/float-scene', () => ({ FloatScene: FakeScene }));
vi.mock('@/components/jazz/music', () => ({
  CellarMusic: class {
    start = music.start;
    hear = music.hear;
    dispose = music.dispose;
  },
}));

import JackFloat, { type FloatMount } from './JackFloat';

const mount = async (props: FloatMount = {}) => {
  render(<JackFloat {...props} />);
  await waitFor(() => expect(FakeScene.made).toHaveLength(1));
  act(() => FakeScene.made[0].onOpen());
  return FakeScene.made[0];
};
const talk = [
  { who: 'Crocodile Jack', text: 'You found me.' },
  { who: 'Crocodile Jack', text: 'Do not make me fall.' },
];
const goOn = () => screen.queryByRole('button', { name: 'Go on' });

beforeEach(() => {
  FakeScene.made = [];
  FakeScene.broken = false;
  for (const f of Object.values(music)) f.mockClear();
});
afterEach(cleanup);

describe('meeting Jack on the water', () => {
  it('is only to look at when nobody speaks', async () => {
    await mount();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByTestId('line')).toBeNull();
    expect(goOn()).toBeNull();
    expect(screen.getByRole('link', { name: 'All places' }).getAttribute('href')).toBe(
      '/space-robots/roam',
    );
  });

  it('says nothing before you see him', async () => {
    render(<JackFloat talk={talk} onDone={vi.fn()} />);
    await waitFor(() => expect(FakeScene.made).toHaveLength(1));
    expect(screen.getByRole('status').textContent).toBe('Out on the water');
    expect(screen.queryByTestId('line')).toBeNull();
    expect(goOn()).toBeNull();
  });

  it('goes on line by line, by tap or Enter, and then hands back to the story', async () => {
    const done = vi.fn();
    const s = await mount({ talk, onDone: done });
    expect(screen.getByTestId('line').textContent).toBe('Crocodile JackYou found me.');
    fireEvent.click(goOn() as HTMLElement);
    expect(screen.getByTestId('line').textContent).toBe('Crocodile JackDo not make me fall.');
    expect(done).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(done).toHaveBeenCalledOnce();
    expect(FakeScene.made).toEqual([s]);
  });

  it('keeps the last line up when no story waits for it', async () => {
    await mount({ talk });
    fireEvent.click(goOn() as HTMLElement);
    expect(goOn()).toBeNull();
    expect(screen.getByTestId('line').textContent).toContain('fall');
  });

  it('leaves the way the story wants it, and to its music', async () => {
    const leave = vi.fn();
    await mount({ onLeave: leave, quiet: true });
    fireEvent.pointerDown(window);
    expect(music.start).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(leave).toHaveBeenCalledOnce();
  });

  it('says so when the browser has no WebGL', async () => {
    FakeScene.broken = true;
    render(<JackFloat />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/WebGL/);
  });
});
