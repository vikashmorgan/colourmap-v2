import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  session: null as object | null,
  value: null as unknown,
  upsert: vi.fn(async (_row: { key: string; value: unknown }) => ({ error: null })),
  broken: false,
}));
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getSession: async () => {
        if (db.broken) throw new Error('offline');
        return { data: { session: db.session } };
      },
    },
    from: () => ({
      upsert: db.upsert,
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: db.value ? { value: db.value } : null }) }),
      }),
    }),
  }),
}));

import { further, loadStory, meetStory, parseSave, STORY_KEY, saveStory } from './story-save';

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://db');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'key');
  Object.assign(db, { session: {}, value: null, broken: false });
  db.upsert.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('a save', () => {
  it('is read back, and anything else is no save', () => {
    expect(parseSave({ step: 'gap', run: 2, who: 'neither' })).toEqual({
      step: 'gap',
      run: 2,
      who: 'neither',
    });
    expect(parseSave({ step: 'gap', run: 2, who: 'x' })).toEqual({ step: 'gap', run: 2 });
    // What you did with the postman stays with you.
    expect(parseSave({ step: 'yard', run: 2, fate: 'saved' })?.fate).toBe('saved');
    // And so does what the mechanic built, and how the race went.
    expect(parseSave({ step: 'pit', run: 2, tune: 'fast', first: true })).toEqual({
      step: 'pit',
      run: 2,
      tune: 'fast',
      first: true,
    });
    expect(parseSave({ step: 'pit', run: 2, tune: 'x', first: 1 })).toEqual({
      step: 'pit',
      run: 2,
    });
    expect(parseSave({ step: 'yard', run: 2, fate: 'x' })).toEqual({ step: 'yard', run: 2 });
    // From before the first mission: the opening's last step leads up the mountain now.
    expect(parseSave({ step: 'end', run: 2 })).toEqual({ step: 'tower', run: 2 });
    // Whoever had won the tower goes on to the lake.
    expect(parseSave({ step: 'done', run: 2 })).toEqual({ step: 'lake', run: 2 });
    for (const bad of [
      null,
      'gap',
      { step: 'moon', run: 1 },
      { step: 'gap' },
      { step: 'gap', run: Number.NaN },
    ])
      expect(parseSave(bad)).toBeNull();
    localStorage.setItem(STORY_KEY, '{oops');
    expect(loadStory()).toBeNull();
  });

  it('gives way to the one further on, and to a story begun later', () => {
    const [walk, gap] = [
      { step: 'walk', run: 1 },
      { step: 'gap', run: 1 },
    ] as const;
    expect(further(walk, gap)).toBe(gap);
    expect(further(gap, walk)).toBe(gap);
    const anew = { step: 'fight', run: 2 } as const;
    expect(further(gap, anew)).toBe(anew);
    expect(further(anew, gap)).toBe(anew);
    expect(further(null, gap)).toBe(gap);
    expect(further(null, null)).toBeNull();
  });
});

describe('keeping it', () => {
  it('stays on the device without an account, and goes up with one', async () => {
    db.session = null;
    await saveStory({ step: 'walk', run: 1 });
    expect(loadStory()).toEqual({ step: 'walk', run: 1 });
    expect(db.upsert).not.toHaveBeenCalled();
    db.session = {};
    await saveStory({ step: 'sand', run: 1 });
    expect(db.upsert.mock.calls[0][0]).toMatchObject({
      key: STORY_KEY,
      value: { step: 'sand', run: 1 },
    });
  });

  it('plays on without a network, a database or room to store', async () => {
    db.broken = true;
    await saveStory({ step: 'walk', run: 1 });
    expect(await meetStory()).toEqual({ save: { step: 'walk', run: 1 }, account: false });
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    expect((await meetStory()).account).toBe(false);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    await expect(saveStory({ step: 'gap', run: 1 })).resolves.toBeUndefined();
  });
});

describe('coming back', () => {
  it('takes the account’s save when that is further, and keeps it here', async () => {
    await saveStory({ step: 'walk', run: 1 });
    db.upsert.mockClear();
    db.value = { step: 'chief', run: 1 };
    expect(await meetStory()).toEqual({ save: { step: 'chief', run: 1 }, account: true });
    expect(loadStory()?.step).toBe('chief');
    expect(db.upsert).not.toHaveBeenCalled();
  });

  it('sends this device’s save up when that is further', async () => {
    localStorage.setItem(STORY_KEY, JSON.stringify({ step: 'gap', run: 1 }));
    db.value = { step: 'walk', run: 1 };
    expect((await meetStory()).save?.step).toBe('gap');
    expect(db.upsert).toHaveBeenCalledOnce();
  });

  it('is only this device’s when you are not signed in, or nothing at all', async () => {
    expect(await meetStory()).toEqual({ save: null, account: true });
    db.session = null;
    expect(await meetStory()).toEqual({ save: null, account: false });
  });
});
