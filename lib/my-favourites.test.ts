import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  signedIn: true,
  value: null as unknown,
  error: null as object | null,
  upsert: vi.fn(),
}));
vi.mock('@/lib/my-robot', () => ({
  account: async () =>
    db.signedIn
      ? {
          upsert: async (row: { value: unknown }) => {
            db.upsert(row);
            db.value = row.value;
          },
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: db.value ? { value: db.value } : null,
                error: db.error,
              }),
            }),
          }),
        }
      : null,
}));

import { addTo, NO_FAVOURITES, robotOnly } from '@/lib/art/favourites';
import { DEFAULT_BUILD } from '@/lib/art/robot-build';
import { FAVOURITES_ROW, keepFavourites, loadFavourites, meetFavourites } from './my-favourites';

const robot = robotOnly(DEFAULT_BUILD);
const mine = addTo(NO_FAVOURITES, 'mine', robot);
const theirs = addTo(NO_FAVOURITES, 'theirs', { ...robot, head: 'bell' });
const ids = (f: typeof mine) => f.saved.map((x) => x.id);

beforeEach(() => {
  localStorage.clear();
  db.upsert.mockClear();
  Object.assign(db, { signedIn: true, value: null, error: null });
});
afterEach(() => vi.restoreAllMocks());

it('keeps them on this device without an account', async () => {
  db.signedIn = false;
  expect(loadFavourites()).toEqual(NO_FAVOURITES);
  expect(keepFavourites(mine)).toBe(true);
  expect(await meetFavourites()).toEqual(mine);
  expect(db.upsert).not.toHaveBeenCalled();
});

it('puts those of this device and the account together, and writes only what is new', async () => {
  db.value = theirs;
  keepFavourites(mine);
  await vi.waitFor(() => expect(db.upsert).toHaveBeenCalledTimes(1));
  expect(db.upsert.mock.calls[0][0]).toMatchObject({ key: FAVOURITES_ROW });
  expect(ids(loadFavourites())).toEqual(['mine', 'theirs']);
  await meetFavourites();
  expect(db.upsert).toHaveBeenCalledTimes(1);
});

it('leaves the account alone when it cannot be read', async () => {
  db.error = {};
  localStorage.clear();
  expect(await meetFavourites()).toEqual(NO_FAVOURITES);
  expect(db.upsert).not.toHaveBeenCalled();
});

it('says so when this browser keeps nothing', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('full');
  });
  expect(keepFavourites(mine)).toBe(false);
});
