// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FIGHTERS } from '@/lib/art/blade-fighters';
import { DEFAULT_BUILD } from '@/lib/art/robot-build';

const portraitOf = vi.hoisted(() => vi.fn(() => 'data:image/webp;base64,mine'));
vi.mock('@/components/blade/portrait', () => ({ portraitOf }));
const loadRobot = vi.hoisted(() => vi.fn());
vi.mock('@/lib/my-robot', () => ({ loadRobot }));

import { FighterMenu } from './FighterMenu';

afterEach(() => {
  cleanup();
  portraitOf.mockClear();
  vi.restoreAllMocks();
});
const src = (name: RegExp) =>
  screen.getByRole('button', { name }).querySelector('img')?.getAttribute('src');

describe('the menu of robots', () => {
  it('shows every robot, marks the last one, and hands over the one you choose', () => {
    loadRobot.mockReturnValue({ ...DEFAULT_BUILD });
    const pick = vi.fn();
    render(<FighterMenu last="scout" onPick={pick} />);
    expect(screen.getAllByRole('button')).toHaveLength(FIGHTERS.length);
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1);
    const scout = screen.getByRole('button', { name: /The scout/, pressed: true });
    // Its name is written with a capital, without the article.
    expect(scout.textContent).toContain('Scout');
    fireEvent.click(screen.getByRole('button', { name: /The leader/ }));
    expect(pick).toHaveBeenCalledExactlyOnceWith('leader');
    expect(screen.getByRole('link').getAttribute('href')).toBe('/robot-builder');
    // Nothing built yet: the picture that is there already.
    expect(portraitOf).not.toHaveBeenCalled();
    expect(src(/Your robot/)).toBe('/blade/fighters/mine.webp');
  });

  it('draws the robot you built', async () => {
    loadRobot.mockReturnValue({ ...DEFAULT_BUILD, main: '#123456' });
    render(<FighterMenu last="mine" onPick={() => {}} />);
    await waitFor(() => expect(src(/Your robot/)).toBe('data:image/webp;base64,mine'));
    expect(src(/Lantern/)).toBe('/blade/fighters/lantern.webp');
  });

  it('keeps the yellow one where it cannot be drawn', async () => {
    loadRobot.mockReturnValue({ ...DEFAULT_BUILD, main: '#123456' });
    portraitOf.mockImplementationOnce(() => {
      throw new Error('no WebGL');
    });
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<FighterMenu last="mine" onPick={() => {}} />);
    await waitFor(() => expect(said).toHaveBeenCalled());
    expect(src(/Your robot/)).toBe('/blade/fighters/mine.webp');
  });
});
