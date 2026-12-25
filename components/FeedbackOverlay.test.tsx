// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { path } = vi.hoisted(() => ({ path: { current: '/day' } }));
vi.mock('next/navigation', () => ({ usePathname: () => path.current }));
vi.mock('@/lib/hooks/use-designer-observations', () => ({
  useDesignerObservations: () => ({
    observations: [],
    register: vi.fn(),
    remove: vi.fn(),
    setDone: vi.fn(),
  }),
}));

import FeedbackOverlay from './FeedbackOverlay';

const dot = () => screen.queryByRole('button', { name: 'Open developer feedback mode' });
const menu = () => screen.queryByRole('button', { name: 'Close developer mode' });

describe('FeedbackOverlay', () => {
  beforeEach(() => {
    path.current = '/day';
  });
  afterEach(cleanup);

  it('stays closed however fast the page is tapped', () => {
    render(<FeedbackOverlay />);
    for (let i = 0; i < 6; i++) fireEvent.pointerUp(document.body);
    expect(menu()).toBeNull();
  });

  it('opens from its dot', () => {
    render(<FeedbackOverlay />);
    fireEvent.click(dot() as HTMLElement);
    expect(menu()).not.toBeNull();
  });

  it('is not there at all in the games', () => {
    path.current = '/geometry-field/blade';
    render(<FeedbackOverlay />);
    expect(dot()).toBeNull();
    expect(menu()).toBeNull();
  });
});
