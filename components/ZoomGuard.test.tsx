// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { path } = vi.hoisted(() => ({ path: { current: '/space-play' } }));
vi.mock('next/navigation', () => ({ usePathname: () => path.current }));

import ZoomGuard from './ZoomGuard';

const root = document.documentElement;
let view: EventTarget & { width: number };

function zoomTo(width: number) {
  view.width = width;
  act(() => {
    view.dispatchEvent(new Event('resize'));
  });
}

describe('ZoomGuard', () => {
  beforeEach(() => {
    path.current = '/space-play';
    view = Object.assign(new EventTarget(), { width: 412 });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: view });
    Object.defineProperty(root, 'clientWidth', { configurable: true, value: 412 });
  });
  afterEach(cleanup);

  it('hands the fingers back to the browser while a game is zoomed, and only then', () => {
    render(<ZoomGuard />);
    expect(root.hasAttribute('data-play')).toBe(true);
    expect(root.hasAttribute('data-page-zoomed')).toBe(false);

    zoomTo(165);
    expect(root.hasAttribute('data-page-zoomed')).toBe(true);

    zoomTo(412);
    expect(root.hasAttribute('data-page-zoomed')).toBe(false);
  });

  it('sees a page that was already zoomed when the game opened', () => {
    view.width = 165;
    render(<ZoomGuard />);
    expect(root.hasAttribute('data-page-zoomed')).toBe(true);
  });

  it('leaves zoom alone outside the games, and clears up on the way out', () => {
    view.width = 165;
    const { rerender } = render(<ZoomGuard />);
    path.current = '/day';
    rerender(<ZoomGuard />);
    zoomTo(100);
    expect(root.hasAttribute('data-play')).toBe(false);
    expect(root.hasAttribute('data-page-zoomed')).toBe(false);
  });

  it('works without visualViewport', () => {
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: null });
    render(<ZoomGuard />);
    expect(root.hasAttribute('data-page-zoomed')).toBe(false);
  });
});
