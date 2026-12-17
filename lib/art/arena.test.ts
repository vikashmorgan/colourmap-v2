import { describe, expect, it } from 'vitest';

import {
  ENEMY_SIDE,
  MAX_WAVE_SIZE,
  PLAYER_ID,
  playerEntry,
  TEAM_COLOURS,
  TEAM_NAMES,
  watchRoster,
  waveKinds,
  waveRoster,
  waveScale,
} from './arena';
import { CACTI } from './cacti';
import { ARENA_RADIUS, WEAPONS } from './melee';
import { robotById } from './robots';

describe('playerEntry', () => {
  it('is Spindle with a sword and shield, on your own side', () => {
    const you = playerEntry();
    expect(you.shield).toBe(true);
    expect(you.id).toBe(PLAYER_ID);
    expect(you.model).toEqual({ kind: 'robot', id: 'spindle' });
    expect(you.weapon).toBe('sword');
    expect(you.side ?? you.team).toBe('player');
  });
});

describe('waves', () => {
  it('starts gently with two goblins', () => {
    const w = waveRoster(1);
    expect(w).toHaveLength(2);
    expect(w.every((e) => e.team === 'goblins')).toBe(true);
  });

  it('puts every enemy on one side, so they team up on you', () => {
    for (let n = 1; n <= 8; n++) for (const e of waveRoster(n)) expect(e.side).toBe(ENEMY_SIDE);
  });

  it('grows, mixes the kinds and gets tougher', () => {
    for (let n = 1; n < 10; n++) {
      expect(waveKinds(n + 1).length).toBeGreaterThanOrEqual(waveKinds(n).length);
      expect(waveScale(n + 1).hp).toBeGreaterThan(waveScale(n).hp);
    }
    expect(waveKinds(30).length).toBeLessThanOrEqual(MAX_WAVE_SIZE);
    expect(new Set(waveRoster(4).map((e) => e.team)).size).toBeGreaterThanOrEqual(3);
    const kesh3 = waveRoster(3).find((e) => e.model.id === 'kesh');
    const kesh4 = waveRoster(4).find((e) => e.model.id === 'kesh');
    expect(kesh4?.hp).toBeGreaterThan(kesh3?.hp ?? 0);
  });

  it('brings in every kind of enemy by wave 5, cacti included', () => {
    const seen = new Set<string>();
    for (let n = 1; n <= 5; n++) for (const e of waveRoster(n)) seen.add(e.team);
    expect(seen).toEqual(new Set(['goblins', 'cacti', 'lizards', 'robots']));
    const cacti = new Set<string>();
    for (let n = 1; n <= 5; n++)
      for (const e of waveRoster(n)) if (e.team === 'cacti') cacti.add(e.model.id);
    expect(cacti).toEqual(new Set(CACTI.map((c) => c.id)));
  });

  it('comes in at the far edge from you, inside the ring, with unique ids', () => {
    const w = waveRoster(6, { x: 0, z: 5 });
    expect(new Set(w.map((e) => e.id)).size).toBe(w.length);
    for (const e of w) {
      expect(Math.hypot(e.x, e.z)).toBeLessThan(ARENA_RADIUS);
      expect(e.z).toBeLessThan(5);
      expect(WEAPONS[e.weapon]).toBeDefined();
    }
  });
});

describe('watchRoster', () => {
  it('has four enemy teams, each for itself, and no you', () => {
    const r = watchRoster();
    expect(r.some((e) => e.team === 'player')).toBe(false);
    expect(new Set(r.map((e) => e.team))).toEqual(
      new Set(['goblins', 'cacti', 'lizards', 'robots']),
    );
    expect(r.every((e) => e.side === undefined)).toBe(true);
    expect(new Set(r.map((e) => e.id)).size).toBe(r.length);
    for (const e of r)
      if (e.model.kind === 'robot') expect(robotById(e.model.id).id).toBe(e.model.id);
  });

  it('makes lizardmen tougher and goblins quicker', () => {
    const r = watchRoster();
    const g = r.find((e) => e.team === 'goblins');
    const l = r.find((e) => e.team === 'lizards');
    expect(l?.hp).toBeGreaterThan(g?.hp ?? 0);
    expect(g?.speed).toBeGreaterThan(l?.speed ?? 0);
  });
});

it('names and colours every team', () => {
  for (const t of ['player', 'robots', 'goblins', 'lizards', 'cacti'] as const) {
    expect(TEAM_NAMES[t]).toBeTruthy();
    expect(TEAM_COLOURS[t]).toMatch(/^#/);
  }
});
