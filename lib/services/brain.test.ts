import { beforeEach, describe, expect, it, vi } from 'vitest';

const selectOrderBy = vi.fn();
const selectWhere = vi.fn(() => ({ orderBy: selectOrderBy }));
const selectFrom = vi.fn(() => ({ where: selectWhere }));
const select = vi.fn(() => ({ from: selectFrom }));

const insertReturning = vi.fn();
const insertValues = vi.fn((_v: Record<string, unknown>[]) => ({ returning: insertReturning }));
const insert = vi.fn(() => ({ values: insertValues }));

const updateReturning = vi.fn();
const updateWhere = vi.fn(() => ({ returning: updateReturning }));
const updateSet = vi.fn((_s: Record<string, unknown>) => ({ where: updateWhere }));
const update = vi.fn(() => ({ set: updateSet }));

const { getDb } = vi.hoisted(() => ({
  getDb: vi.fn(() => ({ select, insert, update })),
}));

vi.mock('@/lib/db/client', () => ({ getDb }));

import { addBrainItems, listBrain, setBrainItemDone } from './brain';

const ROW = {
  id: 'b1',
  userId: 'u1',
  ring: 'city',
  cluster: 'Sky Maps',
  kind: 'step',
  title: 'Pick 25 places',
  body: null,
  url: null,
  position: 1,
  done: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('the brain store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    selectOrderBy.mockResolvedValue([ROW]);
    insertReturning.mockResolvedValue([{ id: 'b1' }, { id: 'b2' }]);
    updateReturning.mockResolvedValue([{ ...ROW, done: true }]);
  });

  it('lists items without their owner or timestamps', async () => {
    const items = await listBrain('u1');
    expect(items).toEqual([
      {
        id: 'b1',
        ring: 'city',
        cluster: 'Sky Maps',
        kind: 'step',
        title: 'Pick 25 places',
        body: null,
        url: null,
        position: 1,
        done: false,
      },
    ]);
  });

  it('adds every item under the caller in one write', async () => {
    const count = await addBrainItems('u1', [
      { ring: 'me', cluster: 'a', kind: 'idea', title: 'x', body: null, url: null, position: null },
      {
        ring: 'me',
        cluster: 'a',
        kind: 'step',
        title: 'y',
        body: null,
        url: null,
        position: 1,
        done: true,
      },
    ]);
    expect(count).toBe(2);
    expect(insert).toHaveBeenCalledTimes(1);
    const values = insertValues.mock.calls[0][0];
    expect(values.map((v) => [v.userId, v.done])).toEqual([
      ['u1', false],
      ['u1', true],
    ]);
  });

  it('writes nothing for an empty list', async () => {
    expect(await addBrainItems('u1', [])).toBe(0);
    expect(insert).not.toHaveBeenCalled();
  });

  it('ticks a step off and stamps the change', async () => {
    const item = await setBrainItemDone('u1', 'b1', true);
    expect(item?.done).toBe(true);
    expect(updateSet.mock.calls[0][0]).toMatchObject({ done: true });
    expect(updateSet.mock.calls[0][0].updatedAt).toBeInstanceOf(Date);
  });

  it('returns null for an item that is not the caller’s', async () => {
    updateReturning.mockResolvedValue([]);
    expect(await setBrainItemDone('u1', 'nope', true)).toBeNull();
  });
});
