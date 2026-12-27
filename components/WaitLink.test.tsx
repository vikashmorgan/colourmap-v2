import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const link = vi.hoisted(() => ({ pending: false, prefetch: [] as unknown[] }));
vi.mock('next/link', () => ({
  default: ({ prefetch, children, ...rest }: { prefetch: unknown; children: ReactNode }) => {
    link.prefetch.push(prefetch);
    return <a {...rest}>{children}</a>;
  },
  useLinkStatus: () => ({ pending: link.pending }),
}));

import WaitLink from './WaitLink';

const door = () => (
  <WaitLink href="/petit-velo" line="Petit vélo" className="door">
    Ride
  </WaitLink>
);

describe('a door of the menus', () => {
  afterEach(() => {
    cleanup();
    link.pending = false;
    link.prefetch = [];
  });

  it('brings the atom up over the whole screen from the press until the place is there', () => {
    const { rerender } = render(door());
    expect(screen.queryByTestId('atom')).toBeNull();
    link.pending = true;
    rerender(door());
    const atom = screen.getByTestId('atom');
    expect(atom.textContent).toContain('Petit vélo');
    // Not inside the door, whose box would cut it off.
    expect(atom.parentElement).toBe(document.body);
    link.pending = false;
    rerender(door());
    expect(screen.queryByTestId('atom')).toBeNull();
  });

  it('fetches the place once you point at its door, by mouse or by key, not before', () => {
    render(door());
    const a = screen.getByRole('link', { name: 'Ride' });
    expect(a.getAttribute('href')).toBe('/petit-velo');
    expect(link.prefetch.at(-1)).toBe(false);
    fireEvent.pointerEnter(a);
    expect(link.prefetch.at(-1)).toBeNull();
    cleanup();
    render(door());
    expect(link.prefetch.at(-1)).toBe(false);
    fireEvent.focus(screen.getByRole('link', { name: 'Ride' }));
    expect(link.prefetch.at(-1)).toBeNull();
  });
});
