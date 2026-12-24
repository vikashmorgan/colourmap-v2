import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SHIP_COLOURS } from '@/lib/art/space-paint';
import { ShipPaint } from './ShipPaint';

afterEach(cleanup);

describe('the paint choice', () => {
  it('shows every shade by name, the chosen one and its finish pressed', () => {
    render(<ShipPaint look={{ colour: 'rust', wear: 'worn' }} onChange={() => {}} />);
    for (const c of SHIP_COLOURS)
      expect(screen.getByRole('button', { name: c.name }).getAttribute('aria-pressed')).toBe(
        String(c.id === 'rust'),
      );
    expect(screen.getByTestId('paint-name').textContent).toBe('Rust');
    expect(screen.getByRole('button', { name: 'Worn' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Clean' }).getAttribute('aria-pressed')).toBe(
      'false',
    );
  });

  it('changes the colour and the finish each on its own', () => {
    const onChange = vi.fn();
    render(<ShipPaint look={{ colour: 'rust', wear: 'worn' }} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sage' }));
    expect(onChange).toHaveBeenLastCalledWith({ colour: 'sage', wear: 'worn' });
    fireEvent.click(screen.getByRole('button', { name: 'Clean' }));
    expect(onChange).toHaveBeenLastCalledWith({ colour: 'rust', wear: 'clean' });
  });
});
