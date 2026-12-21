import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { gainXp, START_LOADOUT } from '@/lib/art/ship-powers';
import { PowerSymbol, PowersHud, PowerTree, useTouchLayout } from './PowersHud';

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

describe('PowersHud on a phone (2026-12-17: "make game easy for phone users")', () => {
  const base = {
    loadout: START_LOADOUT,
    energy: 50,
    ready: [true, true, false],
    active: [false, false, false],
  };

  it('shows big round thumb buttons with no key letters, firing on the press without steering', () => {
    const onFire = vi.fn();
    const onSwitch = vi.fn();
    const steer = vi.fn();
    render(
      <div onPointerDown={steer}>
        <PowersHud {...base} touch onFire={onFire} onSwitch={onSwitch} />
      </div>,
    );
    expect(screen.getByTestId('drive-powers').dataset.layout).toBe('touch');
    const bolt = screen.getByLabelText(/Lightning bolt, 25 energy/);
    expect(bolt.textContent).not.toContain('J');
    fireEvent.pointerDown(bolt);
    expect(onFire).toHaveBeenCalledWith(0);
    fireEvent.pointerDown(screen.getByTestId('drive-power-ring'));
    expect(onFire).toHaveBeenLastCalledWith(2);
    fireEvent.pointerDown(screen.getByTestId('drive-powers-school'));
    expect(onSwitch).toHaveBeenCalled();
    expect(screen.queryByTestId('drive-powers-tree')).toBeNull();
    expect(steer).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Energy')).toBeTruthy();
  });

  it('lays the buttons in one low row on a short screen, clear of the corner buttons', () => {
    const h = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', { value: 290, configurable: true });
    render(<PowersHud {...base} touch />);
    const hud = screen.getByTestId('drive-powers');
    expect(hud.dataset.layout).toBe('touch-row');
    expect(hud.style.right).toBe('88px');
    expect(
      Number.parseInt(hud.style.bottom, 10) + Number.parseInt(hud.style.height, 10),
    ).toBeLessThan(290 - 56);
    const bottoms = ['bolt', 'shock', 'ring'].map(
      (p) => screen.getByTestId(`drive-power-${p}`).style.bottom,
    );
    expect(bottoms).toEqual(['0px', '6px', '6px']);
    Object.defineProperty(window, 'innerHeight', { value: h, configurable: true });
  });

  it('the tree drops the key letters and keeps taps off the road', () => {
    const steer = vi.fn();
    render(
      <div onPointerDown={steer}>
        <PowerTree loadout={START_LOADOUT} touch />
      </div>,
    );
    expect(screen.getByText('Close')).toBeTruthy();
    expect(screen.getByTestId('drive-tree-electric').textContent).not.toMatch(/Lightning bolt J/);
    fireEvent.pointerDown(screen.getByTestId('drive-power-tree'));
    expect(steer).not.toHaveBeenCalled();
  });

  it('opens the tree at the side, not over the middle of the road (2026-12-18)', () => {
    render(<PowerTree loadout={START_LOADOUT} />);
    const tree = screen.getByTestId('drive-power-tree').style;
    expect(tree.right).toBe('0px');
    expect(tree.top).toBe('0px');
    expect(tree.bottom).toBe('0px');
    expect(tree.left).toBe('');
  });

  it('knows a touch screen from its coarse pointer, and follows a change', () => {
    let listener: ((e: { matches: boolean }) => void) | undefined;
    const mm = vi.fn(() => ({
      matches: true,
      addEventListener: (_: string, f: (e: { matches: boolean }) => void) => {
        listener = f;
      },
      removeEventListener: vi.fn(),
    }));
    const was = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', { value: mm, configurable: true });
    const { result } = renderHook(() => useTouchLayout());
    expect(mm).toHaveBeenCalledWith('(pointer: coarse)');
    expect(result.current).toBe(true);
    act(() => listener?.({ matches: false }));
    expect(result.current).toBe(false);
    Object.defineProperty(window, 'matchMedia', { value: was, configurable: true });
  });
});
