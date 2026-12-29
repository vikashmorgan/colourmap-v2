import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AtomWait from './AtomWait';

describe('the atom while you wait', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    Reflect.deleteProperty(Element.prototype, 'getAnimations');
  });

  it('says what you wait for, and thins away when it is there', () => {
    vi.useFakeTimers();
    const { rerender } = render(<AtomWait line="Saddling the lizard" />);
    expect(screen.getByRole('status').textContent).toBe('Saddling the lizard');
    rerender(<AtomWait line="Saddling the lizard" done />);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('atom').className).toContain('aw-gone');
    act(() => vi.advanceTimersByTime(600));
    expect(screen.queryByTestId('atom')).toBeNull();
    // Something else to wait for: it is back.
    rerender(<AtomWait line="The mounds" />);
    expect(screen.getByRole('status').textContent).toBe('The mounds');
  });

  it('is not seen at all with nothing to wait for from the start', () => {
    render(<AtomWait line="Down to Mars" done />);
    expect(screen.queryByTestId('atom')).toBeNull();
  });

  it('keeps the way back in reach, and the buttons of the game away until it runs', () => {
    const page = (done: boolean) => (
      <div>
        <AtomWait line="Out to space" done={done} />
        <header>
          <a href="/">All places</a>
        </header>
        <div>
          <button type="button">Fire</button>
        </div>
      </div>
    );
    const { rerender } = render(page(false));
    expect(screen.getByRole('link', { name: 'All places' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Fire' })).toBeNull();
    rerender(page(true));
    expect(screen.getByRole('button', { name: 'Fire' })).toBeDefined();
  });

  it('turns by the page’s clock, so the one in the next place carries on from here', () => {
    const turning = { startTime: 812 };
    const fading = { startTime: 812, transitionProperty: 'opacity' };
    Element.prototype.getAnimations = () => [turning, fading] as unknown as Animation[];
    render(<AtomWait line="Free roam" />);
    expect(turning.startTime).toBe(0);
    expect(fading.startTime).toBe(812);
  });
});
