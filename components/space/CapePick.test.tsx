import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BUILD_KEY, DEFAULT_BUILD } from '@/lib/art/robot-build';
import { keepRobot, loadRobot } from '@/lib/my-robot';
import { CapePick, loadMainCape } from './CapePick';

describe('choosing a cape', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it('says which one he wears, and a press puts on the next and keeps it', () => {
    const onChange = vi.fn();
    render(<CapePick cape={loadMainCape()} onChange={onChange} pill={{}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cape: none' }));
    expect(onChange).toHaveBeenCalledWith('cape');
    expect(loadMainCape()).toBe('cape');
  });

  it('is the cape of the robot you built, and its bottles come back after the last one', () => {
    keepRobot({ ...DEFAULT_BUILD, head: 'bell', back: 'bottles' });
    expect(loadMainCape()).toBe('none');
    const press = (now: string) => {
      const { unmount } = render(<CapePick cape={loadMainCape()} onChange={() => {}} pill={{}} />);
      fireEvent.click(screen.getByRole('button', { name: `Cape: ${now}` }));
      unmount();
    };
    press('none');
    expect(loadRobot()).toMatchObject({ head: 'bell', back: 'cape' });
    keepRobot({ ...loadRobot(), back: 'stripedcape' });
    press('striped');
    expect(loadRobot()).toMatchObject({ head: 'bell', back: 'bottles' });
  });

  it('starts without one when what was kept makes no sense', () => {
    window.localStorage.setItem(BUILD_KEY, '{"back":"curtain"}');
    expect(loadMainCape()).toBe('none');
  });
});
