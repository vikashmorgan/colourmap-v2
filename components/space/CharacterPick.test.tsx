import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CharacterPick, loadMainCharacter } from './CharacterPick';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe('choosing who you play as', () => {
  it('goes round the characters and back, for this visit only', () => {
    const onChange = vi.fn();
    const { rerender } = render(<CharacterPick who="detective" onChange={onChange} pill={{}} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Play as Lantern' }));
    expect(onChange).toHaveBeenLastCalledWith('lantern');
    expect(loadMainCharacter()).toBe('lantern');
    expect(localStorage).toHaveLength(0);
    rerender(<CharacterPick who="lantern" onChange={onChange} pill={{}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play as the yellow robot' }));
    expect(onChange).toHaveBeenLastCalledWith('yellow');
    expect(loadMainCharacter()).toBe('yellow');
  });

  it('still changes you when the device keeps nothing', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const onChange = vi.fn();
    render(<CharacterPick who="detective" onChange={onChange} pill={{}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play as Lantern' }));
    expect(onChange).toHaveBeenCalledWith('lantern');
    expect(loadMainCharacter()).toBe('yellow');
  });
});
