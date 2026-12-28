import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import RidePick from './RidePick';

afterEach(cleanup);

it('links to each ride and lights the one you are on', () => {
  render(<RidePick on="velo" />);
  const [lizard, velo] = [
    screen.getByRole('link', { name: 'Lizard' }),
    screen.getByRole('link', { name: 'Bicycle' }),
  ];
  expect(lizard.getAttribute('href')).toBe('/geometry-field/ride');
  expect(velo.getAttribute('href')).toBe('/petit-velo');
  expect(velo.getAttribute('aria-current')).toBe('page');
  expect(lizard.getAttribute('aria-current')).toBeNull();
});

it('offers more of the same kind on the lit one', () => {
  const open = vi.fn();
  render(<RidePick on="bike" change={{ label: 'Change bike', open }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Change bike' }));
  expect(open).toHaveBeenCalledOnce();
  expect(screen.queryByRole('link', { name: 'Hover bikes' })).toBeNull();
  expect(screen.getByRole('link', { name: 'Spaceship' }).getAttribute('href')).toBe('/space-play');
});
