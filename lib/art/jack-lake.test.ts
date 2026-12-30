import { describe, expect, it } from 'vitest';
import {
  answer,
  BEFORE_JACK,
  BOATS,
  BODYGUARDS,
  boatAt,
  COMES_IN,
  CREW,
  closedAt,
  company,
  DECK,
  DESK,
  GUESTS,
  goalOf,
  goOn,
  groundAt,
  HOUSE,
  JACK,
  JACK_NAME,
  JETTY,
  jackTalk,
  type LakeTale,
  newLakeTale,
  onDeck,
  SHOAL,
  SPEAKS_FROM,
  saidOf,
  sandAt,
  shoreAt,
  solids,
  stepLake,
  swimmer,
  viewOf,
} from './jack-lake';

const met = (): LakeTale => {
  const tale = newLakeTale();
  stepLake(tale, BEFORE_JACK, 0.1);
  return tale;
};

describe('the lake', () => {
  it('has the house over the water, and sand where you come in', () => {
    for (let a = 0; a < 6.28; a += 0.3)
      expect(shoreAt(Math.sin(a) * DECK.r, Math.cos(a) * DECK.r)).toBeGreaterThan(5);
    expect(shoreAt(0, JETTY.to)).toBeLessThan(0);
    expect(sandAt(0, 0)).toBeLessThan(-1);
    expect(sandAt(0, 120)).toBeGreaterThan(0);
  });

  it('can be walked from the sand over the jetty to him, with no step on the way', () => {
    let before = groundAt(COMES_IN.x, COMES_IN.z);
    for (let z = COMES_IN.z; z > BEFORE_JACK[1]; z -= 0.25) {
      expect(closedAt(0, z), `z ${z}`).toBe(false);
      const y = groundAt(0, z);
      expect(Math.abs(y - before), `z ${z}`).toBeLessThan(0.25);
      before = y;
    }
    expect(before).toBe(DECK.y);
  });

  it('lets nobody into the water or away over the desert', () => {
    for (const [x, z] of [
      [4, 40],
      [DECK.r + 1, 0],
      [0, -40],
      [40, 80],
      [0, 97],
    ])
      expect(closedAt(x, z), `${x},${z}`).toBe(true);
    expect(closedAt(0, 5)).toBe(false);
  });
});

describe('the party', () => {
  it('stands on the terrace, clear of the columns, the desk, him and each other', () => {
    const all = [...GUESTS, JACK];
    for (const [i, g] of all.entries()) {
      expect(onDeck(g.x, g.z)).toBe(true);
      expect(Math.hypot(g.x - DESK.x, g.z - DESK.z)).toBeGreaterThan(DESK.r + 0.5);
      for (const o of all.slice(i + 1))
        expect(Math.hypot(g.x - o.x, g.z - o.z)).toBeGreaterThan(1.2);
    }
    // The way in and the place before him stay free.
    for (const g of GUESTS)
      expect(Math.hypot(g.x - BEFORE_JACK[0], g.z - BEFORE_JACK[1])).toBeGreaterThan(4);
  });

  it('has everybody doing something', () => {
    const deeds = new Set(GUESTS.map((g) => g.deed));
    expect([...deeds].sort()).toEqual([
      'cheer',
      'dance',
      'drink',
      'hair',
      'laugh',
      'talk',
      'toast',
      'turn',
    ]);
    expect(GUESTS.some((g) => g.who === 'robot')).toBe(true);
  });

  it('comes by boat too, bow first and never on land', () => {
    for (const b of BOATS)
      for (let t = 0; t < 300; t += 7) {
        const p = boatAt(b, t);
        const q = boatAt(b, t + 0.1);
        expect(shoreAt(p.x, p.z)).toBeGreaterThan(3);
        expect(Math.hypot(p.x, p.z)).toBeGreaterThan(DECK.r + 3);
        const ahead = Math.sin(p.yaw) * (q.x - p.x) + Math.cos(p.yaw) * (q.z - p.z);
        expect(ahead).toBeGreaterThan(0);
      }
  });

  it('has his bodyguards behind him, clear of the columns and of where you stand', () => {
    for (const g of BODYGUARDS) {
      expect(Math.hypot(g.x, g.z)).toBeLessThan(DECK.r - 1);
      const ahead = Math.sin(JACK.yaw) * (g.x - JACK.x) + Math.cos(JACK.yaw) * (g.z - JACK.z);
      expect(ahead).toBeLessThan(0);
      expect(Math.hypot(g.x - JACK.x, g.z - JACK.z)).toBeGreaterThan(2);
      expect(Math.hypot(g.x - BEFORE_JACK[0], g.z - BEFORE_JACK[1])).toBeGreaterThan(4);
      const others = solids().filter(([x, z]) => x !== g.x || z !== g.z);
      for (const [x, z, r] of others) expect(Math.hypot(g.x - x, g.z - z)).toBeGreaterThan(r + 0.3);
      expect(solids()).toContainEqual([g.x, g.z, 0.8]);
    }
  });

  it('has the whole Miami crew on the terrace, out of the way', () => {
    expect(new Set(CREW.map((c) => c.who)).size).toBe(8);
    for (const c of CREW) {
      expect(onDeck(c.x, c.z)).toBe(true);
      expect(Math.hypot(c.x - BEFORE_JACK[0], c.z - BEFORE_JACK[1])).toBeGreaterThan(4);
      expect(Math.abs(c.x) > JETTY.wide / 2 || c.z < 10, c.who).toBe(true);
      const others = solids().filter(([x, z]) => x !== c.x || z !== c.z);
      for (const [x, z, r] of others)
        expect(Math.hypot(c.x - x, c.z - z), c.who).toBeGreaterThan(Math.min(r, 0.8) + 0.3);
      expect(solids()).toContainEqual([c.x, c.z, 0.8]);
    }
  });

  it('draws fewer on a phone, and lets you walk where they would be', () => {
    const few = company(true);
    expect(few.guards.map((g) => g.who)).toEqual(['crocodile']);
    expect(few.guests).toHaveLength(GUESTS.length - 4);
    expect(few.crew).toEqual(CREW.slice(0, 2));
    expect(solids(few)).toHaveLength(solids().length - 5 - (CREW.length - 2));
  });

  it('stops you at every column, guest and at Jack', () => {
    const all = solids();
    expect(all.length).toBeGreaterThan(HOUSE.columns + GUESTS.length);
    expect(all).toContainEqual([JACK.x, JACK.z, 1.1]);
  });
});

describe('the piranhas', () => {
  it('stay in the water round the house, and now and then one jumps clear of the jetty', () => {
    let jumped = 0;
    for (let i = 0; i < SHOAL; i++)
      for (let t = 0; t < 240; t += 0.4) {
        const s = swimmer(i, t);
        expect(Math.hypot(s.x, s.z)).toBeGreaterThan(DECK.r);
        if (s.y < 0.2) continue;
        jumped++;
        expect(Math.abs(s.x) > JETTY.wide / 2 || s.z < 0).toBe(true);
      }
    expect(jumped).toBeGreaterThan(10);
  });
});

describe('what is said', () => {
  it('shows the way to him, with a thought or two', () => {
    const tale = newLakeTale();
    const you = [COMES_IN.x, COMES_IN.z] as const;
    expect(goalOf(tale, [...you])).toMatchObject({ name: 'The house on the lake' });
    expect(stepLake(tale, [...you], 0.1)).toBeNull();
    stepLake(tale, [...you], 1);
    expect(saidOf(tale).line?.text).toContain('Green light');
    expect(saidOf(tale).line?.who).toBeUndefined();
    stepLake(tale, [0, 30], 0.1);
    stepLake(tale, [0, 30], 1);
    expect(saidOf(tale).line?.text).toContain('by boat');
    expect(viewOf(tale, false)).toBeNull();
  });

  it('begins when you are near him, waits at his question, and then sets you free', () => {
    const tale = newLakeTale();
    expect(stepLake(tale, [JACK.x, JACK.z + SPEAKS_FROM + 0.2], 0.1)).toBeNull();
    expect(stepLake(tale, [JACK.x, JACK.z + SPEAKS_FROM - 0.2], 0.1)).toBe('jack');
    expect(goalOf(tale, BEFORE_JACK)).toBeNull();
    expect(saidOf(tale).line?.who).toBe(JACK_NAME);
    answer(tale, 'fish');
    expect(tale.chose).toBeNull();
    goOn(tale);
    goOn(tale);
    expect(saidOf(tale).choices).toHaveLength(3);
    // No way past the question but an answer.
    expect(goOn(tale)).toBeNull();
    expect(stepLake(tale, BEFORE_JACK, 60)).toBeNull();
    expect(saidOf(tale).choices).toHaveLength(3);
    answer(tale, 'nobody');
    expect(tale.chose).toBeNull();
    answer(tale, 'fish');
    expect(saidOf(tale)).toMatchObject({ line: { text: jackTalk().choices[1].reply } });
    expect(goOn(tale)).toBeNull();
    expect(goOn(tale)).toBe('free');
    expect(saidOf(tale)).toEqual({ line: null, choices: [] });
    expect(goalOf(tale, BEFORE_JACK)).toBeNull();
    expect(stepLake(tale, BEFORE_JACK, 5)).toBeNull();
    expect(goOn(tale)).toBeNull();
  });

  it('goes on by itself when a line has been read', () => {
    const tale = met();
    stepLake(tale, BEFORE_JACK, 30);
    expect(tale.beat).toBe(1);
  });

  it('knows what you told the chief', () => {
    const lines = (['man', 'neither', 'unknown'] as const).map((a) => jackTalk(a).says[0]);
    expect(new Set([...lines, jackTalk().says[0]]).size).toBe(4);
    // Whatever you ask him there, he ends by asking for a tape.
    for (const { id } of jackTalk('man').choices) {
      const tale = met();
      const heard: string[] = [];
      for (let i = 0; i < 12 && tale.stage === 'jack'; i++) {
        heard.push(saidOf(tale, 'man').line?.text ?? '');
        answer(tale, id, 'man');
        goOn(tale, 'man');
      }
      expect(heard.at(-1), id).toContain('one tape');
    }
    expect(jackTalk().after.join()).not.toContain('tape');
    // Only in the story did you come for the page with your name.
    expect(jackTalk('man').choices.map((c) => c.id)).toEqual(['page', 'juice', 'fish']);
    expect(jackTalk().choices.map((c) => c.id)).toEqual(['juice', 'fish', 'nothing']);
  });

  it('is seen from before him, on a wide and on a tall screen', () => {
    const tale = met();
    for (const tall of [true, false]) {
      const v = viewOf(tale, tall);
      expect(v?.at[2]).toBeGreaterThan(JACK.z);
      expect(v?.at[1]).toBeGreaterThan(DECK.y + 1);
    }
  });
});
