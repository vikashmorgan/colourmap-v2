import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CharacterPick, loadMainCharacter } from './CharacterPick';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('choosing who you play as', () => {
  it('shows who you are, and keeps the one you tap on this device', () => {
    const onChange = vi.fn();
    render(<CharacterPick who="lantern" onChange={onChange} pill={{}} />);
    expect(screen.getByRole('button', { name: 'Lantern' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    const shades = screen.getByRole('button', { name: 'Shades' });
    expect(shades.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(shades);
    expect(onChange).toHaveBeenCalledWith('shades');
    expect(loadMainCharacter()).toBe('shades');
  });

  it('still changes you when the device keeps nothing', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const onChange = vi.fn();
    render(<CharacterPick who="lantern" onChange={onChange} pill={{}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Shades' }));
    expect(onChange).toHaveBeenCalledWith('shades');
    expect(loadMainCharacter()).toBe('lantern');
  });
});
