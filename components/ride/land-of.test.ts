import { expect, it, vi } from 'vitest';

vi.mock('./world', () => ({ rideWorld: () => 'dunes' }));
vi.mock('./roam-world', () => ({ roamWorld: (phone: boolean) => `mars ${phone}` }));

import { landOf } from './land-of';

it('gives the dunes, or all of Mars for free roam', async () => {
  expect((await landOf(false))()).toBe('dunes');
  expect((await landOf(true))()).toBe('mars false');
});
