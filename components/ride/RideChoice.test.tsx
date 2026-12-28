import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import RideChoice from './RideChoice';

afterEach(cleanup);
const card = (id: 'a' | 'b' | 'c') => ({
  id,
  name: `Ride ${id}`,
  line: 'Goes',
  picture: '/x.webp',
});
const RIDES = [card('a'), card('b'), card('c')];

it('lights the one you had, and gives back the one you press', () => {
  const onPick = vi.fn();
  render(<RideChoice title="Choose" rides={RIDES} on="b" onPick={onPick} onBack={vi.fn()} />);
  const b = screen.getByRole('button', { name: /Ride b/ });
  expect(b.getAttribute('aria-pressed')).toBe('true');
  expect(document.activeElement).toBe(b);
  fireEvent.click(screen.getByRole('button', { name: /Ride c/ }));
  expect(onPick).toHaveBeenCalledWith('c');
});

it('is walked with the keys, which do not reach the game behind it', () => {
  const [onBack, behind] = [vi.fn(), vi.fn()];
  window.addEventListener('keydown', behind);
  render(<RideChoice title="Choose" rides={RIDES} onPick={vi.fn()} onBack={onBack} />);
  const press = (code: string) => fireEvent.keyDown(document.activeElement ?? window, { code });
  press('ArrowRight');
  press('KeyD');
  press('ArrowRight');
  expect(document.activeElement?.textContent).toContain('Ride c');
  press('ArrowLeft');
  expect(document.activeElement?.textContent).toContain('Ride b');
  press('Space');
  press('Escape');
  expect(onBack).toHaveBeenCalledOnce();
  expect(behind).not.toHaveBeenCalled();
  cleanup();
  press('Escape');
  expect(behind).toHaveBeenCalledOnce();
  window.removeEventListener('keydown', behind);
});

it('goes back by its button, in its own words', () => {
  const onBack = vi.fn();
  render(
    <RideChoice title="Choose" rides={RIDES} back="Ride on" onPick={vi.fn()} onBack={onBack} />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Ride on' }));
  expect(onBack).toHaveBeenCalledOnce();
});
