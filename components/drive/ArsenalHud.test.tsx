import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EMPTY_ARSENAL } from '@/lib/art/arsenal';
import { ArsenalHud, ammoLine, EdgeFlash } from './ArsenalHud';

afterEach(cleanup);

const ammo = { ...EMPTY_ARSENAL.ammo, laser: 5, shield: 1 };

describe('ArsenalHud (2026-12-06: "a button that says press … to attack", "5 lasers left")', () => {
  it('names the ammo left', () => {
    expect(ammoLine('laser', 5)).toBe('5 lasers left');
    expect(ammoLine('shield', 1)).toBe('1 shield left');
  });

  it('shows each power held with its symbol, the ammo line and the attack button', () => {
    const onFire = vi.fn();
    render(
      <ArsenalHud ammo={ammo} pick="laser" roll={null} shield={0} zapped={0} onFire={onFire} />,
    );
    expect(screen.getByTitle('Laser')).toBeTruthy();
    expect(screen.getByTitle('Force shield')).toBeTruthy();
    expect(screen.queryByTitle('Dust shark')).toBeNull();
    expect(screen.getByTestId('drive-ammo').textContent).toContain('5 lasers left');
    fireEvent.click(screen.getByTestId('drive-attack'));
    expect(onFire).toHaveBeenCalled();
    expect(screen.getByTestId('drive-attack').textContent).toContain('Press X to attack');
  });

  it('shows nothing with no ammo', () => {
    render(<ArsenalHud ammo={EMPTY_ARSENAL.ammo} pick={null} roll={null} shield={0} zapped={0} />);
    expect(screen.queryByTestId('drive-arsenal')).toBeNull();
  });

  it('spins the roller when an orb is grabbed', () => {
    render(
      <ArsenalHud ammo={ammo} pick="laser" roll={{ arm: 'laser', id: 1 }} shield={0} zapped={0} />,
    );
    expect(screen.getByTestId('drive-roller')).toBeTruthy();
  });
});

describe('EdgeFlash', () => {
  it('flashes when its count steps, not at first', () => {
    const { rerender } = render(<EdgeFlash count={0} colour="red" testId="f" />);
    expect(screen.queryByTestId('f')).toBeNull();
    rerender(<EdgeFlash count={1} colour="red" testId="f" />);
    expect(screen.getByTestId('f')).toBeTruthy();
  });
});

describe('ArsenalHud placement', () => {
  it('sits higher when asked (over the thumb buttons on a phone)', () => {
    render(<ArsenalHud ammo={ammo} pick="laser" roll={null} shield={0} zapped={0} bottom={380} />);
    expect(screen.getByTestId('drive-arsenal').style.bottom).toBe('380px');
  });
});
