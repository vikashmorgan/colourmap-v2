import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WeaponRings } from './WeaponRings';

afterEach(cleanup);

const names = (group: HTMLElement) =>
  within(group)
    .getAllByRole('button')
    .map((r) => r.textContent);

describe('the gun rings', () => {
  it('names every gun, lights the one in hand, and takes one on a tap', () => {
    const pick = vi.fn();
    render(<WeaponRings weapon="stasis" onPick={pick} onMod={() => {}} />);
    const guns = screen.getByRole('group', { name: 'Guns' });
    expect(names(guns)).toEqual(['Lasers', 'Rays', 'Stasis']);
    const pressed = within(guns)
      .getAllByRole('button')
      .map((r) => r.getAttribute('aria-pressed'));
    expect(pressed).toEqual(['false', 'false', 'true']);
    fireEvent.click(screen.getByRole('button', { name: 'Rays: Echo' }));
    expect(pick).toHaveBeenCalledWith('rays');
  });

  it('shows all three attacks of the gun in hand by name, one tap each', () => {
    const mod = vi.fn();
    const { rerender } = render(
      <WeaponRings
        weapon="rays"
        mods={{ lasers: 'twin', rays: 'nova', stasis: 'chain' }}
        onPick={() => {}}
        onMod={mod}
      />,
    );
    const attacks = screen.getByRole('group', { name: 'Rays: attacks' });
    expect(names(attacks)).toEqual(['Echo', 'Lance', 'Nova']);
    expect(screen.getByRole('button', { name: 'Nova' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Lance' }));
    expect(mod).toHaveBeenCalledWith('lance');
    rerender(<WeaponRings weapon="lasers" onPick={() => {}} onMod={mod} />);
    expect(names(screen.getByRole('group', { name: 'Lasers: attacks' }))).toEqual([
      'Rapid',
      'Twin',
      'Spread',
    ]);
  });
});
