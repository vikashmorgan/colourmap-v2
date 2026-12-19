import { describe, expect, it } from 'vitest';
import {
  type Battle,
  type Bolt,
  dist,
  IDLE_PAD,
  newBattle,
  playerOf,
  step,
  type Vec3,
} from './space';
import {
  BRIEF_AT,
  CLOSE_WARN,
  CREW,
  CRUISER_HP,
  coreOf,
  cruiserDistance,
  HURT_WARN,
  type Mission,
  newMission,
  objectives,
  RAID_FIRST,
  RAID_SIZE,
  SHIELD_RADIUS,
  stepMission,
  TURRET_HP,
  TURRET_RANGE,
} from './space-mission';

/** A quiet battle: no rocks, everyone far off, the briefing already said. */
function setup(): { b: Battle; m: Mission } {
  const b = newBattle();
  b.rocks = [];
  b.mines = [];
  b.hoops = [];
  for (const c of b.crafts) {
    if (c.player) continue;
    c.pos = [5000 + c.id * 50, 0, 5000];
    c.cool = 99;
  }
  playerOf(b).pos = [0, 0, 0];
  const m = newMission(b);
  m.briefed = true;
  m.raid.next = 999;
  return { b, m };
}

const shot = (pos: Vec3, dmg: number): Bolt => ({
  pos,
  vel: [0, 0, 1],
  side: 'ember',
  life: 1,
  dmg,
  heavy: false,
  mine: true,
});

const radio = (b: Battle) =>
  b.events.filter((e) => e.type === 'radio') as { who: string; text: string }[];

describe('a new mission', () => {
  it('raises the shield and places three escort cruisers outside it', () => {
    const { b, m } = setup();
    expect(m.stage).toBe('shields');
    expect(b.raiderGuard).toBe('shield');
    expect(b.shieldRadius).toBe(SHIELD_RADIUS);
    expect(m.cruisers).toHaveLength(3);
    for (const c of m.cruisers) {
      expect(c.hp).toBe(CRUISER_HP);
      expect(dist(c.pos, b.motherships[1].pos)).toBeGreaterThan(SHIELD_RADIUS);
    }
  });

  it('puts four turrets on the main hull', () => {
    const { b, m } = setup();
    expect(m.turrets).toHaveLength(4);
    for (const t of m.turrets) {
      expect(t.hp).toBe(TURRET_HP);
      expect(dist(t.pos, b.motherships[1].pos)).toBeLessThan(b.motherships[1].half + 1);
    }
  });

  it('points the goal at the cruisers, then turrets, then the core', () => {
    const { b, m } = setup();
    expect(objectives(b, m).map((o) => o.name)).toEqual(Array(3).fill('Escort cruiser'));
    m.stage = 'turrets';
    expect(objectives(b, m)).toHaveLength(4);
    m.stage = 'core';
    expect(objectives(b, m)).toEqual([{ pos: coreOf(b), name: 'Core' }]);
    m.stage = 'done';
    expect(objectives(b, m)).toEqual([]);
  });

  it('measures distance to a cruiser along its hull', () => {
    const { m } = setup();
    const c = m.cruisers[0];
    expect(cruiserDistance(c, c.pos)).toBeLessThan(0);
    expect(cruiserDistance(c, [c.pos[0], c.pos[1] + 100, c.pos[2]])).toBeGreaterThan(50);
  });

  it('gives each radio voice a name and its own colour', () => {
    const colours = Object.values(CREW).map((c) => c.colour);
    expect(new Set(colours).size).toBe(3);
    expect(CREW.commander.name).toContain('Commander');
  });
});

describe('the mission in play', () => {
  it('says the briefing once the fight is under way', () => {
    const { b, m } = setup();
    m.briefed = false;
    b.time = BRIEF_AT;
    b.events = [];
    stepMission(b, m, 1 / 60);
    expect(radio(b)[0].who).toBe('commander');
    expect(m.briefed).toBe(true);
  });

  it('drops the shield when all three cruisers fall, then opens the core after the turrets', () => {
    const { b, m } = setup();
    playerOf(b).pos = [9000, 0, -9000];
    for (const c of m.cruisers) {
      b.events = [];
      b.bolts = [shot([...c.pos], CRUISER_HP)];
      stepMission(b, m, 1 / 60);
      expect(c.alive).toBe(false);
      expect(b.events.some((e) => e.type === 'target')).toBe(true);
    }
    expect(m.stage).toBe('turrets');
    expect(b.raiderGuard).toBe('armour');
    for (const t of m.turrets) {
      b.bolts = [shot([...t.pos], TURRET_HP)];
      stepMission(b, m, 1 / 60);
    }
    expect(m.stage).toBe('core');
    expect(b.raiderGuard).toBe(null);
  });

  it('keeps the turrets safe while the shield is up', () => {
    const { b, m } = setup();
    playerOf(b).pos = [9000, 0, -9000];
    const t = m.turrets[0];
    b.bolts = [shot([...t.pos], TURRET_HP)];
    stepMission(b, m, 1 / 60);
    expect(t.alive).toBe(true);
  });

  it('has turrets fire on you within range', () => {
    const { b, m } = setup();
    m.cruisers.forEach((c) => {
      c.alive = false;
    });
    const t = m.turrets[0];
    playerOf(b).pos = [t.pos[0], t.pos[1] + TURRET_RANGE - 50, t.pos[2]];
    b.bolts = [];
    stepMission(b, m, 1 / 60);
    expect(b.bolts.some((x) => x.side === 'raider')).toBe(true);
  });

  it('warns you off the shielded mothership', () => {
    const { b, m } = setup();
    const p = b.motherships[1].pos;
    playerOf(b).pos = [p[0], p[1] + CLOSE_WARN - 10, p[2]];
    b.events = [];
    stepMission(b, m, 1 / 60);
    expect(
      radio(b).some((r) => r.who === 'commander' && /escort cruisers first/.test(r.text)),
    ).toBe(true);
    b.events = [];
    stepMission(b, m, 1 / 60);
    expect(radio(b)).toHaveLength(0);
  });

  it('sends you to the station when you are badly hit', () => {
    const { b, m } = setup();
    playerOf(b).pos = [9000, 0, -9000];
    playerOf(b).hp = playerOf(b).maxHp * (HURT_WARN - 0.1);
    b.events = [];
    stepMission(b, m, 1 / 60);
    expect(radio(b).some((r) => r.who === 'base')).toBe(true);
  });

  it('sends a raid on your carrier and calls you back', () => {
    const { b, m } = setup();
    playerOf(b).pos = [9000, 0, -9000];
    m.raid.next = 0.001;
    b.events = [];
    stepMission(b, m, 1 / 60);
    expect(m.raid.crafts.length).toBeGreaterThan(0);
    expect(m.raid.crafts.length).toBeLessThanOrEqual(RAID_SIZE);
    for (const id of m.raid.crafts) expect(b.crafts[id].raid).toBe(true);
    expect(radio(b)[0].text).toMatch(/hitting our carrier/);
    for (const id of m.raid.crafts) b.crafts[id].alive = false;
    b.events = [];
    stepMission(b, m, 1 / 60);
    expect(radio(b)[0].text).toMatch(/Carrier is clear/);
    expect(m.raid.crafts).toEqual([]);
    expect(RAID_FIRST).toBeGreaterThan(0);
  });

  it('calls the win when the pirate mothership is gone', () => {
    const { b, m } = setup();
    b.phase = 'won';
    b.events = [];
    stepMission(b, m, 1 / 60);
    expect(m.stage).toBe('done');
    expect(radio(b)).toHaveLength(1);
  });

  it('runs with the battle step without errors', () => {
    const { b, m } = setup();
    for (let i = 0; i < 30; i++) {
      step(b, IDLE_PAD, 1 / 30);
      stepMission(b, m, 1 / 30);
    }
    expect(m.stage).toBe('shields');
  });
});
