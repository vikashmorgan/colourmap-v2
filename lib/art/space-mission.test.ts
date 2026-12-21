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
  stepMission,
  TOWER_HP,
  TURRET_HP,
  TURRET_RANGE,
} from './space-mission';
import { fromHull, inTrench, TRENCH_GUN_DMG, ventOf } from './space-trench';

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
  it('has no shield: the destroyer armour holds, with three escort cruisers round it', () => {
    const { b, m } = setup();
    expect(m.stage).toBe('escorts');
    expect(b.raiderGuard).toBe('armour');
    expect(m.cruisers).toHaveLength(3);
    for (const c of m.cruisers) expect(c.hp).toBe(CRUISER_HP);
  });

  it('puts two guns and a control tower on each escort, four guns and two towers on the destroyer', () => {
    const { b, m } = setup();
    for (const c of m.cruisers) {
      const on = m.turrets.filter((t) => t.on === c.on);
      expect(on.filter((t) => t.kind === 'turret')).toHaveLength(2);
      expect(on.filter((t) => t.kind === 'tower')).toHaveLength(1);
      for (const t of on) expect(dist(t.pos, c.pos)).toBeLessThan(80);
    }
    const own = m.turrets.filter((t) => t.on < 0);
    expect(own.filter((t) => t.kind === 'turret')).toHaveLength(4);
    expect(own.filter((t) => t.kind === 'tower')).toHaveLength(2);
    for (const t of own) {
      expect(t.hp).toBe(t.kind === 'tower' ? TOWER_HP : TURRET_HP);
      expect(dist(t.pos, b.motherships[1].pos)).toBeLessThan(b.motherships[1].half + 1);
    }
  });

  it('points the goal at the escort guns and towers, then the destroyer ones, then the core', () => {
    const { b, m } = setup();
    expect(objectives(b, m)).toHaveLength(9);
    expect(objectives(b, m).map((o) => o.name)).toContain('Escort tower');
    m.stage = 'turrets';
    expect(objectives(b, m)).toHaveLength(6);
    expect(objectives(b, m).map((o) => o.name)).toContain('Control tower');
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
    expect(new Set(colours).size).toBe(4);
    expect(CREW.captain.name).toContain('Captain');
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

  it('brings an escort down once its guns and tower are shot off, piece by piece', () => {
    const { b, m } = setup();
    playerOf(b).pos = [9000, 0, -9000];
    const c = m.cruisers[0];
    const parts = m.turrets.filter((t) => t.on === 0);
    b.bolts = [shot([...parts[0].pos], TURRET_HP)];
    b.events = [];
    stepMission(b, m, 1 / 60);
    expect(parts[0].alive).toBe(false);
    expect(c.alive).toBe(true);
    expect(radio(b).some((r) => /2 to go/.test(r.text))).toBe(true);
    for (const t of parts.slice(1)) {
      b.bolts = [shot([...t.pos], TOWER_HP)];
      stepMission(b, m, 1 / 60);
    }
    expect(c.alive).toBe(false);
  });

  it('takes the escort guns down with it when its hull gives out', () => {
    const { b, m } = setup();
    playerOf(b).pos = [9000, 0, -9000];
    const c = m.cruisers[1];
    // Hit the hull away from its guns and tower.
    const f = [Math.sin(c.yaw), 0, Math.cos(c.yaw)];
    b.bolts = [shot([c.pos[0] - f[0] * 70, c.pos[1], c.pos[2] - f[2] * 70], CRUISER_HP)];
    stepMission(b, m, 1 / 60);
    expect(c.alive).toBe(false);
    expect(m.turrets.filter((t) => t.on === 1).every((t) => !t.alive)).toBe(true);
  });

  it('lets you hit the destroyer guns any time, and opens the core once escorts, guns and towers are gone', () => {
    const { b, m } = setup();
    playerOf(b).pos = [9000, 0, -9000];
    const own = m.turrets.filter((t) => t.on < 0);
    b.bolts = [shot([...own[0].pos], TURRET_HP)];
    stepMission(b, m, 1 / 60);
    expect(own[0].alive).toBe(false);
    expect(m.stage).toBe('escorts');
    for (const c of m.cruisers) {
      b.bolts = [shot([...c.pos], CRUISER_HP)];
      stepMission(b, m, 1 / 60);
    }
    expect(m.stage).toBe('turrets');
    expect(b.raiderGuard).toBe('armour');
    for (const t of own.slice(1)) {
      b.bolts = [shot([...t.pos], TOWER_HP)];
      stepMission(b, m, 1 / 60);
    }
    expect(m.stage).toBe('core');
    expect(b.raiderGuard).toBe(null);
  });

  it('has turrets fire on you within range', () => {
    const { b, m } = setup();
    const t = m.turrets.find((x) => x.on === 0 && x.kind === 'turret');
    if (!t) throw new Error('no escort gun');
    playerOf(b).pos = [t.pos[0], t.pos[1] + TURRET_RANGE - 50, t.pos[2]];
    b.bolts = [];
    stepMission(b, m, 1 / 60);
    expect(b.bolts.some((x) => x.side === 'raider')).toBe(true);
  });

  it('the destroyer hits harder than the escort guns', () => {
    const { b, m } = setup();
    const t = m.turrets.find((x) => x.on < 0 && x.kind === 'turret');
    if (!t) throw new Error('no destroyer gun');
    playerOf(b).pos = [t.pos[0], t.pos[1] + 700, t.pos[2]];
    b.bolts = [];
    stepMission(b, m, 1 / 60);
    const shotAt = b.bolts.filter((x) => x.side === 'raider');
    expect(Math.max(...shotAt.map((x) => x.dmg))).toBeGreaterThan(10);
  });

  it('has the Commander say the destroyer is too powerful when you get close', () => {
    const { b, m } = setup();
    const p = b.motherships[1].pos;
    playerOf(b).pos = [p[0], p[1] + CLOSE_WARN - 10, p[2]];
    b.events = [];
    stepMission(b, m, 1 / 60);
    expect(
      radio(b).some((r) => r.who === 'commander' && /too powerful.*Pull back/.test(r.text)),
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
    expect(m.stage).toBe('escorts');
  });
});

describe('the trench run', () => {
  const into = (b: Battle) => {
    const d = b.motherships[1];
    const you = playerOf(b);
    you.pos = fromHull(d, -0.3 * d.half, 0, 0.12 * d.half);
    you.yaw = d.yaw + Math.PI;
    return d;
  };

  it('puts the core at the vents at the end of the trench', () => {
    const { b } = setup();
    expect(coreOf(b)).toEqual(ventOf(b.motherships[1]));
    expect(inTrench(b.motherships[1], coreOf(b))).toBe(true);
  });

  it('calls the trench once, and the wall guns snap at you as you pass', () => {
    const { b, m } = setup();
    into(b);
    const said: string[] = [];
    let shots = 0;
    for (let i = 0; i < 60; i++) {
      step(b, IDLE_PAD, 1 / 30);
      stepMission(b, m, 1 / 30);
      for (const e of b.events) if (e.type === 'radio' && /trench/i.test(e.text)) said.push(e.text);
      shots += b.bolts.filter((x) => x.dmg === TRENCH_GUN_DMG && x.side === 'raider').length;
    }
    expect(said).toHaveLength(1);
    expect(shots).toBeGreaterThan(0);
  });

  it('keeps the destroyer’s own guns quiet while you are down in it', () => {
    const { b, m } = setup();
    into(b);
    step(b, IDLE_PAD, 1 / 30);
    for (const t of m.turrets) t.cool = 0;
    m.trenchCool = m.trenchCool.map(() => 99);
    b.bolts = [];
    stepMission(b, m, 1 / 30);
    const dread = m.turrets.filter((t) => t.on < 0);
    expect(dread.every((t) => t.cool <= 0)).toBe(true);
    for (const t of m.turrets.filter((x) => x.on < 0)) {
      expect(inTrench(b.motherships[1], t.pos, 0)).toBe(false);
    }
  });
});
