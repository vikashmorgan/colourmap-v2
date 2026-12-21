import { describe, expect, it } from 'vitest';

import {
  type BrainItem,
  clustersOf,
  isKind,
  isRing,
  MAX_IMPORT,
  MAX_TITLE,
  nextSteps,
  parseImport,
  placeClusters,
  RING_RADIUS,
  RINGS,
  ringAt,
} from './brain';

let n = 0;
const item = (over: Partial<BrainItem>): BrainItem => ({
  id: `i${n++}`,
  ring: 'me',
  cluster: 'Study',
  kind: 'note',
  title: 'a thought',
  body: null,
  url: null,
  position: null,
  done: false,
  ...over,
});

describe('the four rings', () => {
  it('run from the centre outward: me, us, city, world', () => {
    expect([...RINGS]).toEqual(['me', 'us', 'city', 'world']);
    const radii = RINGS.map((r) => RING_RADIUS[r]);
    expect([...radii].sort((a, b) => a - b)).toEqual(radii);
  });

  it('knows its rings and kinds and refuses anything else', () => {
    expect(isRing('city')).toBe(true);
    expect(isRing('admin')).toBe(false);
    expect(isKind('decision')).toBe(true);
    expect(isKind(3)).toBe(false);
  });

  it('finds the nearest ring to a distance from the centre', () => {
    expect(ringAt(0.05)).toBe('me');
    expect(ringAt(0.47)).toBe('us');
    expect(ringAt(0.95)).toBe('world');
    expect(ringAt(1.4)).toBeNull();
    expect(ringAt(-0.1)).toBeNull();
  });
});

describe('reading an import', () => {
  it('accepts a bare list or an object with items', () => {
    const one = { ring: 'city', cluster: 'Sky Maps', title: 'One gathering a week' };
    expect(parseImport([one])).toMatchObject({ items: [{ title: 'One gathering a week' }] });
    expect(parseImport({ items: [one] })).toMatchObject({ skipped: 0 });
  });

  it('skips an item without a ring, cluster or title and counts it', () => {
    const result = parseImport([
      { ring: 'nowhere', cluster: 'x', title: 'y' },
      { ring: 'me', title: 'no cluster' },
      { ring: 'me', cluster: 'Study', title: '   ' },
      { ring: 'me', cluster: 'Study', title: 'kept' },
    ]);
    expect(result).toMatchObject({ skipped: 3, items: [{ title: 'kept', kind: 'note' }] });
  });

  it('keeps a position only on steps', () => {
    const result = parseImport([
      { ring: 'me', cluster: 'a', title: 's', kind: 'step', position: 2.4 },
      { ring: 'me', cluster: 'a', title: 'i', kind: 'idea', position: 1 },
    ]);
    if ('error' in result) throw new Error(result.error);
    expect(result.items.map((i) => i.position)).toEqual([2, null]);
  });

  it('keeps web links only', () => {
    const result = parseImport([
      { ring: 'me', cluster: 'a', title: 'ok', url: 'https://claude.ai/artifact/x' },
      { ring: 'me', cluster: 'a', title: 'bad', url: 'javascript:alert(1)' },
      { ring: 'me', cluster: 'a', title: 'junk', url: 'not a url' },
    ]);
    if ('error' in result) throw new Error(result.error);
    expect(result.items.map((i) => i.url)).toEqual(['https://claude.ai/artifact/x', null, null]);
  });

  it('trims and caps long text', () => {
    const result = parseImport([{ ring: 'me', cluster: ' a ', title: 'x'.repeat(500) }]);
    if ('error' in result) throw new Error(result.error);
    expect(result.items[0].cluster).toBe('a');
    expect(result.items[0].title).toHaveLength(MAX_TITLE);
  });

  it('refuses what is not a list, an empty list, or too many', () => {
    expect(parseImport('hello')).toEqual({ error: 'expected a list of items' });
    expect(parseImport({ items: [] })).toEqual({ error: 'nothing to import' });
    expect(parseImport(Array.from({ length: MAX_IMPORT + 1 }, () => ({})))).toHaveProperty('error');
  });
});

describe('clusters', () => {
  it('group items by ring and name, the centre first, whatever the case of the name', () => {
    const clusters = clustersOf([
      item({ ring: 'world', cluster: 'Mission' }),
      item({ ring: 'me', cluster: 'Study' }),
      item({ ring: 'me', cluster: 'study' }),
      item({ ring: 'city', cluster: 'Sky Maps' }),
    ]);
    expect(clusters.map((c) => [c.ring, c.name, c.items.length])).toEqual([
      ['me', 'Study', 2],
      ['city', 'Sky Maps', 1],
      ['world', 'Mission', 1],
    ]);
  });

  it('read steps first, then decisions, then the rest', () => {
    const [c] = clustersOf([
      item({ kind: 'link' }),
      item({ kind: 'idea' }),
      item({ kind: 'decision' }),
      item({ kind: 'step' }),
    ]);
    expect(c.items.map((i) => i.kind)).toEqual(['step', 'decision', 'idea', 'link']);
  });

  it('sit evenly on their ring, never at the very top where the ring is named', () => {
    const placed = placeClusters(
      clustersOf([
        item({ ring: 'me', cluster: 'a' }),
        item({ ring: 'me', cluster: 'b' }),
        item({ ring: 'us', cluster: 'c' }),
      ]),
    );
    expect(placed).toHaveLength(3);
    expect(placed[1].angle - placed[0].angle).toBeCloseTo(Math.PI);
    for (const p of placed) {
      const fromTop = Math.abs(Math.cos(p.angle + Math.PI / 2) - 1);
      expect(fromTop).toBeGreaterThan(0.05);
    }
    expect(placed[2].radius).toBe(RING_RADIUS.us);
  });
});

describe('the next-steps line', () => {
  it('holds open steps in their order, unordered ones after', () => {
    const steps = nextSteps([
      item({ kind: 'step', title: 'loose' }),
      item({ kind: 'step', title: 'second', position: 2 }),
      item({ kind: 'idea', title: 'not a step', position: 0 }),
      item({ kind: 'step', title: 'first', position: 1 }),
      item({ kind: 'step', title: 'finished', position: 0, done: true }),
    ]);
    expect(steps.map((s) => s.title)).toEqual(['first', 'second', 'loose']);
  });

  it('stays short', () => {
    const many = Array.from({ length: 20 }, (_, i) => item({ kind: 'step', position: i }));
    expect(nextSteps(many)).toHaveLength(7);
    expect(nextSteps(many, 3)).toHaveLength(3);
  });
});
