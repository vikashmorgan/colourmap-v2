import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WeaponRings } from './WeaponRings';

afterEach(cleanup);

describe('the gun rings', () => {
  it('shows each gun with its choice, the one in hand checked, and picks on tap', () => {
    const pick = vi.fn();
    const mod = vi.fn();
    render(
      <WeaponRings
        weapon="stasis"
        mods={{ lasers: 'twin', missiles: 'heavy', stasis: 'chain' }}
        onPick={pick}
        onMod={mod}
      />,
    );
    const rings = screen.getAllByRole('button');
    expect(rings.map((r) => r.getAttribute('aria-label'))).toEqual([
      'Lasers: Twin',
      'Missiles: Heavy',
      'Stasis: Chain',
    ]);
    expect(rings.map((r) => r.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
    expect(rings[0].textContent).toContain('Twin');
    fireEvent.click(rings[0]);
    expect(pick).toHaveBeenCalledWith('lasers');
    // The gun in hand: a tap changes its choice instead.
    fireEvent.click(rings[2]);
    expect(mod).toHaveBeenCalledTimes(1);
    expect(pick).toHaveBeenCalledTimes(1);
  });

  it('shows the default choices when none are given', () => {
    render(<WeaponRings weapon="lasers" onPick={() => {}} />);
    expect(screen.getByRole('button', { name: 'Lasers: Rapid' })).toBeTruthy();
  });

  it('compact: rings only, with just the gun in hand named under them', () => {
    render(
      <WeaponRings
        compact
        weapon="missiles"
        mods={{ lasers: 'twin', missiles: 'heavy', stasis: 'chain' }}
        onPick={() => {}}
      />,
    );
    for (const r of screen.getAllByRole('button')) expect(r.textContent).toBe('');
    expect(screen.getByTestId('gun-name').textContent).toBe('MISSILES · Heavy');
  });
});
