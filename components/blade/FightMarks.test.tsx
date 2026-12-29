import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COMBOS } from '@/lib/art/blade-craft';
import { standing } from '@/lib/art/stand-still';
import { ComboName, CombosCard, FoeBalance } from './FightMarks';

afterEach(cleanup);

describe('the combos card', () => {
  it('writes each combo in the words of the buttons', () => {
    render(<CombosCard onClose={() => {}} />);
    const keys = (name: string) =>
      [...screen.getByRole('list', { name: `${name}, what to press` }).children].map(
        (li) => li.textContent,
      );
    expect(keys('Moonrise')).toEqual(['Strike', 'Strike', 'Jump', 'Strike']);
    expect(keys('Cyclone')).toEqual(['Strike', 'Strike', 'Force']);
    expect(keys('Silent Cut')).toEqual(['Strike', 'Guard', 'Strike']);
  });

  it('makes the fight wait, keeps its keys to itself, and closes with Escape or its button', () => {
    const close = vi.fn();
    const fight = vi.fn();
    window.addEventListener('keydown', fight);
    const { unmount } = render(<CombosCard onClose={close} />);
    expect(standing()).toBe(true);
    fireEvent.keyDown(document.activeElement ?? window, { key: 'j' });
    expect(fight).not.toHaveBeenCalled();
    fireEvent.keyDown(document.activeElement ?? window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Back to the fight' }));
    expect(close).toHaveBeenCalledTimes(2);
    unmount();
    expect(standing()).toBe(false);
    fireEvent.keyDown(window, { key: 'j' });
    expect(fight).toHaveBeenCalledOnce();
    window.removeEventListener('keydown', fight);
  });
});

describe('over the fight', () => {
  it('shows the balance of whoever you face only once some of it is gone', () => {
    const at = createRef<HTMLDivElement>();
    const { rerender } = render(<FoeBalance u={1} at={at} />);
    expect(at.current?.style.opacity).toBe('0');
    rerender(<FoeBalance u={0.4} at={at} />);
    expect(at.current?.style.opacity).toBe('1');
  });

  it('says the name of the combo', () => {
    render(<ComboName combo={COMBOS[1]} />);
    expect(screen.getByTestId('combo').textContent).toContain('Cyclone');
  });
});
