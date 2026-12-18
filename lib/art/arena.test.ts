import { describe, expect, it } from 'vitest';

import {
  bossRoster,
  cleanOpponents,
  DEFAULT_OPPONENTS,
  deltaEntry,
  ENEMY_GROUPS,
  ENEMY_SIDE,
  enemyAt,
  groupOf,
  MAX_WAVE_SIZE,
  PLAYER_ID,
  playerEntry,
  TEAM_COLOURS,
  TEAM_NAMES,
  watchRoster,
  waveBoss,
  waveKinds,
  waveRoster,
  waveScale,
} from './arena';
import { CACTI } from './cacti';
import { ARENA_RADIUS, WEAPONS } from './melee';
import { robotById } from './robots';

describe('playerEntry', () => {
  it('is Rusty, a Spindle robot, with a sword and shield, healing slowly, on your own side', () => {
    const you = playerEntry();
    expect(you.name).toMatch(/^Rusty/);
    expect(you.shield).toBe(true);
    expect(you.regen).toBeGreaterThan(0);
    expect(you.level).toBe(1);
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

  it('brings in every kind of enemy by wave 4, cacti included', () => {
    const seen = new Set<string>();
    for (let n = 1; n <= 4; n++) for (const e of waveRoster(n)) seen.add(e.team);
    expect(seen).toEqual(new Set(['goblins', 'cacti', 'lizards', 'robots']));
    const cacti = new Set<string>();
    for (let n = 1; n <= 4; n++)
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

  it('shows the transforming kinds at levels 2 and 3, in armour', () => {
    const r = watchRoster().filter((e) => e.model.kind === 'robot' || e.team === 'lizards');
    expect(new Set(r.map((e) => e.level))).toEqual(new Set([2, 3]));
    expect(r.every((e) => e.armour)).toBe(true);
  });

  it('makes lizardmen tougher and goblins quicker', () => {
    const r = watchRoster();
    const g = r.find((e) => e.team === 'goblins');
    const l = r.find((e) => e.team === 'lizards');
    expect(l?.hp).toBeGreaterThan(g?.hp ?? 0);
    expect(g?.speed).toBeGreaterThan(l?.speed ?? 0);
  });
});

describe('enemyAt', () => {
  it('makes a higher level tougher, harder-hitting and better guarded', () => {
    const one = enemyAt('creature:sarrak', 1);
    const three = enemyAt('creature:sarrak', 3);
    expect(three.hp).toBeGreaterThan(one.hp * 2);
    expect(three.power).toBeGreaterThan(one.power ?? 1);
    expect(three.guard ?? 0).toBeGreaterThan(one.guard ?? 0);
  });

  it('grows and armours transforming kinds only from level 2', () => {
    expect(enemyAt('robot:rusk', 1)).toMatchObject({ armour: false, size: 1 });
    const r3 = enemyAt('robot:rusk', 3);
    expect(r3.armour).toBe(true);
    expect(r3.size).toBeGreaterThan(1);
    expect(r3.radius).toBeGreaterThan(enemyAt('robot:rusk', 1).radius);
    // A goblin mage is level 3 by who it is, not by armour.
    expect(enemyAt('creature:murk', 3)).toMatchObject({ armour: false, size: 1 });
  });
});

describe('fighting styles', () => {
  it('has goblins swarm, the staff goblin cast, lizardmen charge, robots guard, cacti box', () => {
    expect(enemyAt('creature:skiv', 1).style).toBe('swarm');
    expect(enemyAt('creature:murk', 3).style).toBe('caster');
    expect(enemyAt('creature:vyss', 1).style).toBe('charge');
    expect(enemyAt('robot:rusk', 1).style).toBe('guard');
    expect(enemyAt('cactus:sol', 3).style).toBe('brawler');
    expect(playerEntry().style).toBeUndefined();
  });
});

describe('levels in the waves', () => {
  it('brings only level 1 robots and lizardmen early, and level 3 late', () => {
    const tf = (n: number) =>
      waveRoster(n).filter((e) => e.model.kind === 'robot' || e.team === 'lizards');
    expect(tf(1).every((e) => e.level === 1)).toBe(true);
    expect(tf(12).every((e) => e.level === 3)).toBe(true);
  });

  it('keeps every enemy slower than you', () => {
    const you = playerEntry();
    for (let n = 1; n <= 30; n++)
      for (const e of waveRoster(n)) expect(e.speed).toBeLessThan(you.speed);
  });
});

it('names and colours every team', () => {
  for (const t of ['player', 'robots', 'goblins', 'lizards', 'cacti'] as const) {
    expect(TEAM_NAMES[t]).toBeTruthy();
    expect(TEAM_COLOURS[t]).toMatch(/^#/);
  }
});

describe('Delta Heroes as bosses', () => {
  it('makes a boss on the Delta team, tougher each time round', () => {
    const k = deltaEntry('krabir');
    expect(k.team).toBe('delta');
    expect(k.boss).toBe(true);
    expect(k.name).toBe('Krabir the Crab Man');
    expect(k.moves?.length).toBe(3);
    expect(deltaEntry('krabir', 1).hp).toBe(Math.round(k.hp * 1.4));
  });

  it('puts a boss at the head of every fifth wave', () => {
    expect(waveBoss(4)).toBeNull();
    expect(waveBoss(5)?.id).toBe('krabir');
    expect(waveBoss(10)?.id).toBe('vatoctopus');
    const w = waveRoster(5);
    expect(w[0].id).toBe('boss-krabir');
    expect(w[0].side).toBe(ENEMY_SIDE);
  });

  it('brings Krabir in with three little crabs and one big one', () => {
    const w = bossRoster('krabir', 0, DEFAULT_OPPONENTS, 5);
    const crabs = w.filter((e) => e.team === 'crabs');
    expect(crabs.map((e) => e.model.id).sort()).toEqual(['big', 'small', 'small', 'small']);
    const small = crabs.find((e) => e.model.id === 'small');
    const big = crabs.find((e) => e.model.id === 'big');
    expect(small && big && small.size < big.size).toBe(true);
    expect(small && big && small.hp < big.hp).toBe(true);
    expect(big?.shield).toBe(true);
    expect(new Set(w.map((e) => e.id)).size).toBe(w.length);
  });

  it('keeps crabs even with every wave kind but one turned off', () => {
    const w = bossRoster('krabir', 0, { kinds: ['goblins'], bosses: ['krabir'] }, 5);
    expect(w.filter((e) => e.team === 'crabs')).toHaveLength(4);
  });

  it('swaps helpers of a kind you turned off for one you kept', () => {
    const w = bossRoster('ahmed', 0, { kinds: ['cacti'], bosses: ['ahmed'] }, 15);
    expect(w.slice(1).every((e) => e.team === 'cacti')).toBe(true);
  });

  it('fights alone in Fight a boss now', () => {
    expect(bossRoster('jim')).toHaveLength(1);
  });

  it('has no boss waves when no bosses are chosen', () => {
    const w = waveRoster(5, undefined, { kinds: [...ENEMY_GROUPS], bosses: [] });
    expect(w.some((e) => e.team === 'delta')).toBe(false);
  });
});

describe('choosing opponents', () => {
  it('only brings the kinds you leave on', () => {
    const opp = { kinds: ['goblins' as const], bosses: [] };
    for (const n of [1, 3, 6, 9]) {
      const w = waveRoster(n, undefined, opp);
      expect(w.length).toBeGreaterThan(0);
      expect(w.every((e) => e.team === 'goblins')).toBe(true);
    }
    expect(waveKinds(6, ['robots']).every((k) => groupOf(k) === 'robots')).toBe(true);
  });

  it('knows which group each enemy is in; crabs are in none', () => {
    expect(groupOf('robot:rusk')).toBe('robots');
    expect(groupOf('cactus:burr')).toBe('cacti');
    expect(groupOf('creature:skiv')).toBe('goblins');
    expect(groupOf('creature:kesh')).toBe('lizards');
    expect(groupOf('crab:small')).toBeNull();
  });

  it('cleans what was kept: junk, unknown names, nothing at all', () => {
    expect(cleanOpponents(null)).toEqual(DEFAULT_OPPONENTS);
    expect(cleanOpponents({ kinds: ['robots', 'dragons'], bosses: ['jim', 'nobody'] })).toEqual({
      kinds: ['robots'],
      bosses: ['jim'],
    });
    expect(cleanOpponents({ kinds: [], bosses: [] }).kinds).toEqual(ENEMY_GROUPS);
  });
});
