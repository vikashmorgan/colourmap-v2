import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const show = (name: string) => ({
  default: (p: object) => <p data-testid="ride">{`${name} ${JSON.stringify(p)}`}</p>,
});
vi.mock('@/components/BikeRide', () => show('bike'));
vi.mock('@/components/VeloRide', () => show('velo'));
vi.mock('@/components/LizardRide', () => show('lizard'));
vi.mock('@/components/GlideRide', () => show('glide'));

import { ROAM_RIDES, ROAM_SPOTS } from '@/lib/art/free-roam';
import FreeRide from './FreeRide';

afterEach(cleanup);

const PAGE = {
  bike: 'bike',
  velo: 'velo',
  lizard: 'lizard',
  snail: 'lizard',
  foot: 'lizard',
  megalodon: 'glide',
  seahorse: 'glide',
  ship: 'glide',
};

it.each(ROAM_RIDES)('$name opens, where you chose to start', async ({ id }) => {
  const { begin } = ROAM_SPOTS[3];
  render(<FreeRide on={id} from="domes" />);
  const line = (await screen.findByTestId('ride')).textContent ?? '';
  expect(line.split(' ')[0]).toBe(PAGE[id]);
  expect(line).toContain(JSON.stringify(begin));
});
