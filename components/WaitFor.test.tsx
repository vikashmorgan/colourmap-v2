import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { beginRush, endRush } from '@/components/space/LaunchRush';

const shown = vi.hoisted(() => ({ on: () => {} }));
vi.mock('@/components/space/first-picture', () => ({
  painted: () =>
    new Promise<void>((on) => {
      shown.on = on;
    }),
}));

import { useEffect } from 'react';
import WaitFor, { useHere } from './WaitFor';

let now = 0;
let frame: (() => void) | null = null;
/** One frame of the browser, so long after the last. */
const next = (ms: number) =>
  act(() => {
    now += ms;
    const f = frame;
    frame = null;
    f?.();
  });
const status = () => screen.queryByRole('status')?.textContent;

describe('the atom over a game that builds itself in one go', () => {
  beforeEach(() => {
    now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.stubGlobal('requestAnimationFrame', (f: () => void) => {
      frame = f;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {
      frame = null;
    });
  });
  afterEach(() => {
    cleanup();
    endRush();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const open = async () => {
    render(
      <WaitFor line="Out to space">
        <p>the game</p>
      </WaitFor>,
    );
    // The atom is drawn before the game begins to build.
    expect(status()).toBe('Out to space');
    expect(screen.queryByText('the game')).toBeNull();
    await act(async () => shown.on());
    await waitFor(() => expect(screen.getByText('the game')).toBeDefined());
  };

  it('goes at once when the game has something of its own to show', async () => {
    const Asks = () => {
      const here = useHere();
      useEffect(() => here(), [here]);
      return <p>which one?</p>;
    };
    render(
      <WaitFor line="Out to space">
        <Asks />
      </WaitFor>,
    );
    await act(async () => shown.on());
    await waitFor(() => expect(screen.getByText('which one?')).toBeDefined());
    expect(status()).toBeUndefined();
  });

  it('goes once the game runs smoothly, not between two long frames', async () => {
    await open();
    for (const ms of [16, 16, 2500, 16, 16, 16]) next(ms);
    expect(status()).toBe('Out to space');
    next(16);
    expect(status()).toBeUndefined();
  });

  it('does not keep a slow device waiting for ever', async () => {
    await open();
    for (let i = 0; i < 20; i++) next(300);
    expect(status()).toBe('Out to space');
    next(300);
    expect(status()).toBeUndefined();
  });

  it('stays away on the way out of the mothership, whose own light covers it', () => {
    beginRush();
    render(
      <WaitFor line="Out to space">
        <p>the game</p>
      </WaitFor>,
    );
    expect(screen.getByText('the game')).toBeDefined();
    expect(status()).toBeUndefined();
  });
});
