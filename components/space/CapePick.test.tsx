import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAIN_CAPE_KEY } from '@/lib/art/main-cape';
import { CapePick, loadMainCape } from './CapePick';

describe('choosing a cape', () => {
  beforeEach(() => window.localStorage.clear());

  it('says which one he wears, and a press puts on the next and keeps it', () => {
    const onChange = vi.fn();
    render(<CapePick cape={loadMainCape()} onChange={onChange} pill={{}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cape: none' }));
    expect(onChange).toHaveBeenCalledWith('cape');
    expect(loadMainCape()).toBe('cape');
  });

  it('starts without one when what was kept makes no sense', () => {
    window.localStorage.setItem(MAIN_CAPE_KEY, 'curtain');
    expect(loadMainCape()).toBe('none');
  });
});
