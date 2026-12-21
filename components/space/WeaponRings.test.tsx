import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WEAPON_TAGS, WeaponRings } from './WeaponRings';

afterEach(cleanup);

describe('the gun rings', () => {
  it('shows each gun with its tag, the one in hand checked, and picks on tap', () => {
    const pick = vi.fn();
    render(<WeaponRings weapon="scatter" onPick={pick} />);
    const rings = screen.getAllByRole('button');
    expect(rings.map((r) => r.getAttribute('aria-label'))).toEqual([
      'Lasers',
      'Missiles',
      'Scatter',
    ]);
    expect(rings.map((r) => r.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
    expect(rings[0].textContent).toContain(WEAPON_TAGS.lasers);
    fireEvent.click(rings[0]);
    expect(pick).toHaveBeenCalledWith('lasers');
  });
});
