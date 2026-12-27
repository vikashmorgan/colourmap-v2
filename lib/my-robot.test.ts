import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  session: null as object | null,
  value: null as unknown,
  upsert: vi.fn(async (_row: { key: string; value: unknown }) => ({ error: null })),
  answer: async () => {},
}));
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: { getSession: async () => ({ data: { session: db.session } }) },
    from: () => ({
      upsert: db.upsert,
      select: () => ({
        eq: () => ({
          maybeSingle: async () => {
            await db.answer();
            return { data: db.value ? { value: db.value } : null, error: null };
          },
        }),
      }),
    }),
  }),
}));

import { BUILD_KEY, DEFAULT_BUILD } from '@/lib/art/robot-build';
import { keepRobot, loadRobot, meetRobot, ROBOT_KEY } from './my-robot';

const mine = { ...DEFAULT_BUILD, head: 'bell', back: 'rocket' } as const;
const other = { ...DEFAULT_BUILD, head: 'hammer' } as const;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(5000);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://db');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'key');
  Object.assign(db, { session: {}, value: null, answer: async () => {} });
  db.upsert.mockClear();
  localStorage.clear();
});
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('your robot on this device', () => {
  it('is the first one until you build another, which comes back as you left it', () => {
    expect(loadRobot()).toEqual(DEFAULT_BUILD);
    expect(keepRobot(mine)).toBe(true);
    expect(loadRobot()).toEqual(mine);
  });

  it('is the first one when what is kept makes no sense or storage is closed', () => {
    localStorage.setItem(BUILD_KEY, '{broken');
    expect(loadRobot()).toEqual(DEFAULT_BUILD);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('closed');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('closed');
    });
    expect(loadRobot()).toEqual(DEFAULT_BUILD);
    expect(keepRobot(mine)).toBe(false);
  });
});

describe('your robot in your account', () => {
  it('goes up once after a row of taps, and only when you are signed in', async () => {
    keepRobot(other);
    keepRobot(mine);
    expect(db.upsert).not.toHaveBeenCalled();
    await vi.runAllTimersAsync();
    expect(db.upsert).toHaveBeenCalledTimes(1);
    expect(db.upsert.mock.calls[0][0]).toMatchObject({
      key: ROBOT_KEY,
      value: { ...mine, at: 5000 },
    });
    db.session = null;
    keepRobot(other);
    await vi.runAllTimersAsync();
    expect(db.upsert).toHaveBeenCalledTimes(1);
  });

  it('comes to a device that has none, or an older one', async () => {
    db.value = { ...mine, at: 9000 };
    expect(await meetRobot()).toEqual(mine);
    expect(loadRobot()).toEqual(mine);
    localStorage.setItem(BUILD_KEY, JSON.stringify(other));
    expect(await meetRobot()).toEqual(mine);
    expect(db.upsert).not.toHaveBeenCalled();
  });

  it('gets the newer one of this device, also one from before accounts kept it', async () => {
    localStorage.setItem(BUILD_KEY, JSON.stringify(other));
    expect(await meetRobot()).toEqual(other);
    expect(db.upsert).toHaveBeenCalledTimes(1);
    db.value = { ...mine, at: 4000 };
    keepRobot(other);
    expect(await meetRobot()).toEqual(other);
    expect(db.upsert.mock.lastCall?.[0]).toMatchObject({ value: { head: 'hammer', at: 5000 } });
  });

  it('never keeps you waiting: not without an account, a network or an answer', async () => {
    keepRobot(mine);
    db.answer = () => new Promise(() => {});
    const slow = meetRobot();
    await vi.advanceTimersByTimeAsync(1600);
    expect(await slow).toEqual(mine);
    db.answer = async () => {
      throw new Error('offline');
    };
    expect(await meetRobot()).toEqual(mine);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    expect(await meetRobot()).toEqual(mine);
  });
});
