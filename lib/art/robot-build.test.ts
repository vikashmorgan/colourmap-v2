import { describe, expect, it } from 'vitest';
import {
  BUILD_KEY,
  DEFAULT_BUILD,
  EARS,
  EYES,
  HEADS,
  hexOf,
  isCape,
  LIGHTS,
  loadBuild,
  MOUTHED,
  PAINTS,
  STARTS,
  saveBuild,
  shuffled,
  TRIMS,
  takesMouth,
  toBuild,
} from './robot-build';

const memory = (kept: string | null = null) => {
  const box: Record<string, string> = kept === null ? {} : { [BUILD_KEY]: kept };
  return {
    box,
    getItem: (k: string) => box[k] ?? null,
    setItem: (k: string, v: string) => {
      box[k] = v;
    },
  };
};
const closed = {
  getItem: () => {
    throw new Error('closed');
  },
  setItem: () => {
    throw new Error('closed');
  },
};
/** The same row of chances every time. */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

describe('the robot you build', () => {
  it('offers none of the parts that Vikash took out', () => {
    const eyes = EYES.map((o) => o.id as string);
    for (const id of ['slits', 'crack', 'pair', 'wide']) expect(eyes).not.toContain(id);
    expect(EARS.map((o) => o.id as string)).not.toContain('horn');
  });

  it('knows which heads take a mouth, and which packs are cloth', () => {
    const b = DEFAULT_BUILD;
    expect(takesMouth(b)).toBe(true);
    expect(takesMouth({ ...b, size: 'short' })).toBe(false);
    for (const id of MOUTHED) {
      const head = HEADS.find((h) => h.id === id)?.id;
      expect(head && takesMouth({ ...b, head })).toBe(false);
    }
    expect([isCape('cape'), isCape('halfcape'), isCape('jets')]).toEqual([true, true, false]);
  });

  it('starts from robots made only of parts on offer', () => {
    expect(new Set(STARTS.map((s) => s.name)).size).toBe(STARTS.length);
    for (const s of STARTS)
      expect(toBuild({ ...s.build, place: 'day' })).toEqual({ ...s.build, place: 'day' });
  });

  it('makes whatever was kept whole', () => {
    expect(toBuild(null)).toEqual(DEFAULT_BUILD);
    expect(toBuild('robot')).toEqual(DEFAULT_BUILD);
    expect(
      toBuild({ head: 'bell', eyes: 'slits', main: '#ABCDEF', second: 'red', more: 1 }),
    ).toEqual({ ...DEFAULT_BUILD, head: 'bell', main: '#abcdef' });
  });

  it('comes back as it was left', () => {
    const store = memory();
    const mine = { ...DEFAULT_BUILD, head: HEADS[3].id, back: 'rocket' } as const;
    expect(saveBuild(store, mine)).toBe(true);
    expect(loadBuild(store)).toEqual(mine);
  });

  it('opens with the first robot when nothing can be read, and says when nothing is kept', () => {
    expect(loadBuild(null)).toEqual(DEFAULT_BUILD);
    expect(loadBuild(memory('{broken'))).toEqual(DEFAULT_BUILD);
    expect(loadBuild(closed)).toEqual(DEFAULT_BUILD);
    expect(saveBuild(null, DEFAULT_BUILD)).toBe(false);
    expect(saveBuild(closed, DEFAULT_BUILD)).toBe(false);
  });

  it('makes others by chance: whole, in the same place, in two paints, never with a red crest', () => {
    const now = { ...DEFAULT_BUILD, place: 'orbit' } as const;
    const seen = new Set<string>();
    for (let i = 1; i <= 200; i++) {
      const b = shuffled(now, dice(i * 7919));
      expect(toBuild(b)).toEqual(b);
      expect(b.place).toBe('orbit');
      expect(b.main).not.toBe(b.second);
      expect(b.top).not.toBe('redBrush');
      // One strong idea to a head.
      expect(b.mouth === 'none' || b.top === 'none').toBe(true);
      seen.add(JSON.stringify(b));
    }
    expect(seen.size).toBeGreaterThan(190);
    expect(toBuild(shuffled(now, () => 0.9999999))).toBeTruthy();
  });

  it('knows the colour of a choice', () => {
    expect(hexOf(TRIMS, 'steel')).toBe('#8a847c');
    expect(hexOf(LIGHTS, 'off')).toBeNull();
    expect(hexOf(TRIMS, 'nothing')).toBe(TRIMS[0].hex);
    for (const p of PAINTS) expect(p.hex).toMatch(/^#[0-9a-f]{6}$/);
  });
});
