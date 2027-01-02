import { describe, expect, it } from 'vitest';
import type { BrainItem } from '@/lib/brain';
import {
  MOST,
  nextRoom,
  ownCards,
  ROOMS,
  roomNr,
  STARTERS,
  thought,
  wallOf,
  ZONES,
} from './sky-company';

const item = (o: Partial<BrainItem>): BrainItem =>
  ({
    id: 'x',
    ring: 'city',
    cluster: 'Design',
    kind: 'idea',
    title: 'Mine',
    body: null,
    url: null,
    done: false,
    position: null,
    ...o,
  }) as BrainItem;

describe('the company', () => {
  it('has a question, and two people with their own work, in every room', () => {
    for (const r of ROOMS) {
      expect(r.ask, r.id).toMatch(/\?$/);
      expect(new Set(r.team.map((j) => j.role)).size).toBe(2);
      const zones = wallOf(r.id, STARTERS);
      expect(zones, r.id).toHaveLength(ZONES.length);
      // Every room has something known and something to do next.
      expect(zones[0].length, r.id).toBeGreaterThan(0);
      expect(zones[3].length, r.id).toBeGreaterThan(0);
    }
  });
  it('says where a number comes from', () => {
    const facts = STARTERS.filter((c) => /\d{2,}/.test(c.title + c.body));
    expect(facts.length).toBeGreaterThan(3);
    for (const c of facts) expect(c.url, c.title).toMatch(/^https:/);
  });
  it('goes round its loop and never gets lost', () => {
    const seen = [1];
    for (let i = 0; i < 4; i++) seen.push(nextRoom(seen[i]));
    expect(seen).toEqual([1, 2, 3, 4, 5]);
    expect(nextRoom(5)).toBe(1);
    expect(nextRoom(0)).toBe(1);
  });
  it('finds a room by its name', () => {
    expect(roomNr('design')).toBe(3);
    expect(roomNr('kitchen')).toBeNull();
    expect(roomNr(null)).toBeNull();
  });
});

describe('your own cards', () => {
  it('hang in the room their cluster names, where their kind belongs', () => {
    const own = ownCards([
      item({ id: 'a', cluster: ' design ', kind: 'decision' }),
      item({ id: 'b', cluster: 'Milan presence', kind: 'step' }),
      item({ id: 'c', cluster: 'Groceries' }),
      item({ id: 'd', kind: 'step', done: true }),
    ]);
    expect(own.map((c) => [c.id, c.room, c.zone])).toEqual([
      ['b', 'marketing', 'next'],
      ['a', 'design', 'decided'],
    ]);
  });
  it('come before the others, as many as there are places for', () => {
    const many = Array.from({ length: 12 }, (_, i) => item({ id: `m${i}` }));
    const ideas = wallOf('design', [...STARTERS, ...ownCards(many)])[1];
    expect(ideas).toHaveLength(MOST);
    expect(ideas.every((c) => c.own)).toBe(true);
    expect(ideas[0].id).toBe('m11');
  });
  it('go into the Brain so that they come back to the same place', () => {
    for (const r of ROOMS)
      for (const z of ZONES) {
        const [back] = ownCards([item({ ...thought(r.id, z.id, 'A', ''), id: 'n' })]);
        expect([back.room, back.zone, back.body]).toEqual([r.id, z.id, '']);
      }
  });
});

describe('the overview', () => {
  it('has the next steps of every room', () => {
    const rooms = new Set(wallOf('overview', STARTERS)[3].map((c) => c.room));
    expect(rooms.size).toBe(5);
  });
});
