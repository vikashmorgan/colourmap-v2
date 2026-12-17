import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { gainXp, START_LOADOUT } from '@/lib/art/ship-powers';
import { PowerSymbol, PowersHud, PowerTree } from './PowersHud';

afterEach(cleanup);

describe('PowersHud (docs/specs/drive-powers.md, "HUD")', () => {
  it('shows the school, the energy and its three powers with their keys', () => {
    const onFire = vi.fn();
    const onSwitch = vi.fn();
    const onTree = vi.fn();
    render(
      <PowersHud
        loadout={START_LOADOUT}
        energy={60}
        ready={[true, false, true]}
        active={[false, false, true]}
        onFire={onFire}
        onSwitch={onSwitch}
        onTree={onTree}
      />,
    );
    expect(screen.getByTestId('drive-powers-school').textContent).toContain('Electricity');
    expect(screen.getByLabelText('Energy')).toBeTruthy();
    expect(screen.getByTitle(/Lightning bolt \(J\)/)).toBeTruthy();
    expect(screen.getByTitle(/Side shock \(K\)/)).toBeTruthy();
    expect(screen.getByTitle(/Storm ring \(L\)/)).toBeTruthy();
    fireEvent.click(screen.getByTestId('drive-power-shock'));
    expect(onFire).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByTestId('drive-powers-school'));
    expect(onSwitch).toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('drive-powers-tree'));
    expect(onTree).toHaveBeenCalled();
    expect((screen.getByTestId('drive-power-shock') as HTMLElement).style.opacity).toBe('0.5');
  });

  it("shows the fire school's powers when it is picked", () => {
    render(
      <PowersHud
        loadout={{ ...START_LOADOUT, school: 'fire' }}
        energy={100}
        ready={[true, true, true]}
        active={[false, false, false]}
      />,
    );
    expect(screen.getByTitle(/Flamethrower \(K\)/)).toBeTruthy();
    expect(screen.getByTitle(/Blaze \(L\)/)).toBeTruthy();
  });

  it('draws a symbol for every power', () => {
    for (const p of ['bolt', 'ring', 'fireball', 'blaze', 'rail', 'prism', 'drone'] as const) {
      const { container } = render(<PowerSymbol power={p} />);
      expect(container.querySelector('svg')).toBeTruthy();
      cleanup();
    }
  });
});

describe('PowerTree', () => {
  it('lists every school with its level and points, and buys a rank', () => {
    const onRaise = vi.fn();
    const onClose = vi.fn();
    const l = gainXp(START_LOADOUT, 'fire', 300);
    render(<PowerTree loadout={l} onRaise={onRaise} onClose={onClose} />);
    expect(screen.getByTestId('drive-tree-electric').textContent).toContain('0 points to spend');
    expect(screen.getByTestId('drive-tree-fire').textContent).toContain('Level 2');
    expect(screen.getByTestId('drive-tree-fire').textContent).toContain('1 point to spend');
    expect(screen.getByTestId('drive-tree-laser').textContent).toContain('Rail');
    expect((screen.getByTestId('drive-raise-bolt') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByTestId('drive-raise-flame'));
    expect(onRaise).toHaveBeenCalledWith('flame');
    fireEvent.click(screen.getByText(/Close/));
    expect(onClose).toHaveBeenCalled();
  });

  it('says when a school is at the top', () => {
    render(<PowerTree loadout={gainXp(START_LOADOUT, 'laser', 9000)} />);
    expect(screen.getByTestId('drive-tree-laser').textContent).toContain('top');
  });
});
