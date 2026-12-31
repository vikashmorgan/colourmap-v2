import { describe, expect, it } from 'vitest';
import {
  COATS,
  DEFAULT_BUILD,
  EARS,
  EYES,
  HEADS,
  hasSleeves,
  hexOf,
  isArmy,
  isBiker,
  isCape,
  isGroovy,
  isHat,
  isLamp,
  LIGHTS,
  MOUTHED,
  onTop,
  PAINTS,
  paintsOf,
  STARTS,
  shuffled,
  shuffledInPaint,
  TRIMS,
  takesMouth,
  toBuild,
  wornOver,
} from './robot-build';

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

  it('puts no hat or hood on a lamp, nothing on top under one, and no aerial in the glass bubble', () => {
    const over = (head: string) => wornOver(head).map((o) => o.id);
    expect(over('bulb')).toEqual(['none', 'racer', 'rider', 'space', 'glass']);
    expect(over('block').filter(isHat)).toEqual([
      'goggles',
      'flat',
      'drover',
      'teeth',
      'jungle',
      'steel',
      'miner',
      'peaked',
      'side',
      'budenovka',
      'ushanka',
    ]);
    for (const on of ['teeth', 'hood'] as const)
      expect(onTop(on).map((o) => o.id)).toEqual(['none']);
    const inGlass = onTop('glass').map((o) => o.id);
    for (const id of ['antennas', 'mast', 'spark'] as const) {
      expect(inGlass).not.toContain(id);
      expect(onTop('none').map((o) => o.id)).toContain(id);
    }
    expect(inGlass).toContain('brush');
  });

  it('starts from robots made only of parts on offer', () => {
    for (const key of ['id', 'name'] as const)
      expect(new Set(STARTS.map((s) => s[key])).size).toBe(STARTS.length);
    for (const s of STARTS)
      expect(toBuild({ ...s.build, place: 'mars' })).toEqual({ ...s.build, place: 'mars' });
  });

  it('makes whatever was kept whole', () => {
    expect(toBuild(null)).toEqual(DEFAULT_BUILD);
    expect(toBuild('robot')).toEqual(DEFAULT_BUILD);
    expect(
      toBuild({ head: 'bell', eyes: 'slits', main: '#ABCDEF', second: 'red', more: 1 }),
    ).toEqual({ ...DEFAULT_BUILD, head: 'bell', main: '#abcdef' });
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
      expect(isLamp(b.head) && isHat(b.bubble)).toBe(false);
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

  it('puts a robot from the old day on Mars at the drawing', () => {
    expect(toBuild({ ...DEFAULT_BUILD, head: 'bell', place: 'day' })).toEqual({
      ...DEFAULT_BUILD,
      head: 'bell',
    });
  });

  it('knows the paints of a robot', () => {
    const b = { ...DEFAULT_BUILD, finish: 'chrome', light: 'off' } as const;
    expect(paintsOf(b)).toMatchObject({ plate: b.main, light: null, chrome: true, painted: false });
  });
});

describe('the army clothes on offer', () => {
  it('are sixteen, in their own colours, and only the shirt has sleeves to roll up', () => {
    const army = COATS.map((c) => c.id).filter(isArmy);
    expect(army).toHaveLength(16);
    expect(army.some(isBiker)).toBe(false);
    expect(army.filter(hasSleeves)).toEqual(['army-field']);
    expect(toBuild({ coat: 'army-iron', cut: 'army', cloth: 'khaki' })).toMatchObject({
      coat: 'army-iron',
      cut: 'army',
      cloth: 'khaki',
    });
  });
});

describe('the clothes of the jazz bar guests on offer', () => {
  it('are told from the other coats, and can be kept', () => {
    const groovy = COATS.map((c) => c.id).filter(isGroovy);
    expect(groovy).toHaveLength(6);
    expect(groovy.some(isBiker)).toBe(false);
    expect(isGroovy('poncho')).toBe(false);
    expect(toBuild({ coat: 'groovy-suede', cut: 'flared', cloth: 'plum' })).toMatchObject({
      coat: 'groovy-suede',
      cut: 'flared',
      cloth: 'plum',
    });
  });
});

describe('the biker jackets on offer', () => {
  it('keep their own colour, and are told from the other coats', () => {
    const bikers = COATS.map((c) => c.id).filter(isBiker);
    expect(bikers).toHaveLength(6);
    expect(isBiker('none')).toBe(false);
    expect(isBiker('captain')).toBe(false);
    expect(toBuild({ coat: 'biker-road', sign: 'riders', cuffs: 'rolled' })).toMatchObject({
      coat: 'biker-road',
      sign: 'riders',
      cuffs: 'rolled',
    });
    // A robot kept from before there were signs has none, and its sleeves down.
    expect(toBuild({ coat: 'biker-road' })).toMatchObject({ sign: 'none', cuffs: 'long' });
    expect(bikers.filter(hasSleeves)).toEqual(['biker-road', 'biker-racer', 'biker-denim']);
  });
});

describe('another robot in the same paints', () => {
  it('changes its look and nothing of its colours, and wears nothing of a colour of its own', () => {
    const now = { ...DEFAULT_BUILD, main: '#c23a22', light: 'blue', finish: 'bare' } as const;
    let seed = 7;
    const chance = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const heads = new Set<string>();
    const coats = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const b = shuffledInPaint(now, chance);
      const { main, second, finish, trim, light, dye, capeDye, cloth, star, place } = now;
      expect(b).toMatchObject({
        main,
        second,
        finish,
        trim,
        light,
        dye,
        capeDye,
        cloth,
        star,
        place,
      });
      heads.add(b.head);
      coats.add(b.coat);
    }
    expect(heads.size).toBeGreaterThan(10);
    expect([...coats].sort()).toEqual(['captain', 'none', 'pilot', 'poncho', 'rider']);
  });
});
