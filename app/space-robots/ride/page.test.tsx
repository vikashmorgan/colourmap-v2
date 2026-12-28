import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('@/components/FreeRide', () => ({
  default: ({ on, from }: { on: string; from: string }) => <p>{`${on} from ${from}`}</p>,
}));

import FreeRidePage from './page';

afterEach(cleanup);

it.each([
  [{ on: 'snail', from: 'clay' }, 'snail from clay'],
  [{ on: 'horse', from: 'moon' }, 'bike from dunes'],
  [{}, 'bike from dunes'],
])('reads the ride and the spot from the address: %o', async (query, line) => {
  render(await FreeRidePage({ searchParams: Promise.resolve(query) }));
  expect(screen.getByText(line)).toBeTruthy();
});
