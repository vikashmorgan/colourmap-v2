import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import RidePick from './RidePick';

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
