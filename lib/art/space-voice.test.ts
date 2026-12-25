import { describe, expect, it } from 'vitest';
import { OASIS } from './mars-oasis';
import {
  type Battle,
  damage,
  GATE_SPACE,
  newBattle,
  playerOf,
  RAIDER_AT,
  RAIDER_HALF,
  REPAIR_AT,
  type Vec3,
} from './space';
import { NOVA_AT } from './space-supernova';
import { SWARM_AT } from './space-swarm';
import {
  CAPTAIN_EVERY,
  CAPTAIN_LINES,
  captainLine,
  FLAK_DMG,
  flakFields,
  newVoice,
  newWar,
  stepVoice,
  stepWar,
  ZONE_LINES,
  ZONE_QUIET,
  zoneAt,
} from './space-voice';

const radio = (b: Battle) =>
  b.events.flatMap((e) => (e.type === 'radio' ? [{ who: e.who, text: e.text }] : []));

const at = (b: Battle, p: Vec3) => {
  playerOf(b).pos = [...p];
  b.events = [];
};

/** Just off the dreadnought's prow, inside its zone. */
const UNDER_DREAD: Vec3 = [0, RAIDER_AT[1], RAIDER_AT[2] - RAIDER_HALF - 150];

describe('zones', () => {
  it('knows home, the dreadnought, the supernova, the gate, the lights and the belt', () => {
    const b = newBattle();
    expect(zoneAt(b, REPAIR_AT)).toBe('home');
    expect(zoneAt(b, UNDER_DREAD)).toBe('dread');
    expect(zoneAt(b, NOVA_AT)).toBe('nova');
    expect(zoneAt(b, GATE_SPACE.pos)).toBe('gate');
    expect(zoneAt(b, SWARM_AT)).toBe('lights');
    expect(zoneAt(b, [300, 0, 100])).toBe('belt');
    expect(zoneAt(b, [0, 2000, 0])).toBeNull();
    const mars = newBattle(11, { place: 'mars' });
    expect(zoneAt(mars, REPAIR_AT)).toBeNull();
    expect(zoneAt(mars, [OASIS.x + 300, -200, OASIS.z])).toBe('oasis');
    expect(zoneAt(newBattle(11, { place: 'jungle' }), [300, 0, 100])).toBeNull();
    expect(zoneAt(newBattle(11), [OASIS.x, -200, OASIS.z])).not.toBe('oasis');
  });

  it('speaks as you enter a zone, at most once in its quiet time', () => {
    const b = newBattle();
    const v = newVoice();
    at(b, [0, 2000, 0]);
    stepVoice(b, v, 0.1);
    at(b, NOVA_AT);
    stepVoice(b, v, 0.1);
    expect(radio(b)).toEqual([ZONE_LINES.nova]);
    at(b, [0, 2000, 0]);
    stepVoice(b, v, 0.1);
    at(b, NOVA_AT);
    stepVoice(b, v, 0.1);
    expect(radio(b)).toEqual([]);
    at(b, [0, 2000, 0]);
    stepVoice(b, v, ZONE_QUIET);
    at(b, NOVA_AT);
    stepVoice(b, v, 0.1);
    expect(radio(b)).toEqual([ZONE_LINES.nova]);
  });
});

describe('the pirate captain', () => {
  it('cuts in as you come under his dreadnought', () => {
    const b = newBattle();
    const v = newVoice();
    at(b, UNDER_DREAD);
    stepVoice(b, v, 0.1);
    const lines = radio(b);
    expect(lines[0]).toEqual(ZONE_LINES.dread);
    expect(lines[1].who).toBe('captain');
    expect(CAPTAIN_LINES.close).toContain(lines[1].text as never);
  });

  it('talks on your streaks and your low hull, and once in a while', () => {
    const b = newBattle();
    const v = newVoice();
    at(b, [0, 2000, 0]);
    b.events = [{ type: 'streak', count: 3 }];
    stepVoice(b, v, 0.1);
    expect(radio(b).at(-1)?.who).toBe('captain');
    // He keeps quiet a while after speaking.
    b.events = [{ type: 'streak', count: 4 }];
    stepVoice(b, v, 0.1);
    expect(radio(b).filter((l) => l.who === 'captain')).toHaveLength(0);
    b.events = [];
    playerOf(b).hp = 10;
    stepVoice(b, v, 30);
    expect(CAPTAIN_LINES.low).toContain(radio(b).at(-1)?.text as never);
    b.events = [];
    playerOf(b).hp = 100;
    stepVoice(b, v, CAPTAIN_EVERY);
    expect(CAPTAIN_LINES.idle).toContain(radio(b).at(-1)?.text as never);
  });

  it('has the last word when you are down', () => {
    const b = newBattle();
    const v = newVoice();
    damage(b, playerOf(b), 999);
    b.events = [];
    stepVoice(b, v, 0.1);
    expect(CAPTAIN_LINES.down).toContain(radio(b)[0]?.text as never);
    b.events = [];
    stepVoice(b, v, 0.1);
    expect(radio(b)).toEqual([]);
  });

  it('steps through each mood’s lines', () => {
    expect(captainLine('idle', 0)).toBe(CAPTAIN_LINES.idle[0]);
    expect(captainLine('idle', CAPTAIN_LINES.idle.length)).toBe(CAPTAIN_LINES.idle[0]);
  });
});

describe('the war round you', () => {
  it('bursts flak round the dreadnought and hurts you only inside a burst', () => {
    const b = newBattle();
    const w = newWar(b);
    expect(w.flak.map((f) => f.pos)).toEqual(flakFields(b));
    playerOf(b).pos = [0, 3000, 0];
    const blasts: { far: boolean }[] = [];
    for (let i = 0; i < 300; i++) {
      b.events = [];
      stepWar(b, w, 1 / 30);
      for (const e of b.events) if (e.type === 'blast') blasts.push(e);
    }
    expect(blasts.filter((x) => !x.far).length).toBeGreaterThan(3);
    expect(blasts.filter((x) => x.far).length).toBeGreaterThan(1);
    expect(playerOf(b).hp).toBe(playerOf(b).maxHp);
  });

  it('costs you hull when a burst goes off on you', () => {
    const b = newBattle();
    const w = newWar(b);
    const you = playerOf(b);
    w.flak = [{ pos: [0, 0, 0], next: 0 }];
    you.pos = [0, 0, 0];
    // Bursts land within the field's spread; try until one comes close enough.
    for (let i = 0; i < 400 && you.hp === you.maxHp; i++) {
      w.flak[0].next = 0;
      stepWar(b, w, 0.01);
    }
    expect(you.maxHp - you.hp).toBe(FLAK_DMG);
  });

  it('stays quiet over Mars', () => {
    const b = newBattle(11, { place: 'mars' });
    const w = newWar(b);
    b.events = [];
    for (let i = 0; i < 100; i++) stepWar(b, w, 0.1);
    expect(b.events).toEqual([]);
  });
});
