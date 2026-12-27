// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLACES } from '@/lib/art/blade-places';
import { PlaceMenu } from './PlaceMenu';

afterEach(cleanup);

describe('the menu of arenas', () => {
  it('shows every place with its picture, its name and its power', () => {
    render(<PlaceMenu onPick={() => {}} />);
    const all = screen.getAllByRole('button');
    expect(all).toHaveLength(PLACES.length);
    PLACES.forEach((p, i) => {
      expect(all[i].getAttribute('aria-label')).toBe(`${p.name}. ${p.power}`);
      expect(all[i].textContent).toContain(p.power);
      expect(all[i].querySelector('img')?.getAttribute('src')).toBe(p.picture);
      expect(existsSync(`public${p.picture}`)).toBe(true);
    });
  });

  it('takes you to the one you choose', () => {
    const pick = vi.fn();
    render(<PlaceMenu onPick={pick} />);
    fireEvent.click(screen.getByRole('button', { name: /The Red Halo/ }));
    expect(pick).toHaveBeenCalledExactlyOnceWith('halo');
  });

  it('is walked with the arrow keys, and stays put at the ends', () => {
    render(<PlaceMenu onPick={() => {}} />);
    const menu = screen.getByRole('region', { name: 'Where to fight' });
    const all = screen.getAllByRole('button');
    expect(document.activeElement).toBe(menu);
    fireEvent.keyDown(menu, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(all[0]);
    fireEvent.keyDown(menu, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(all[1]);
    fireEvent.keyDown(menu, { key: 'ArrowLeft' });
    fireEvent.keyDown(menu, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(all[0]);
    fireEvent.keyDown(menu, { key: 'a' });
    expect(document.activeElement).toBe(all[0]);
  });
});
