import { describe, expect, it } from 'vitest';
import {
  canFinish,
  duck,
  type Fight,
  type FightEvent,
  fightHint,
  finish,
  newFight,
  PUNCHES,
  punch,
  SWINGS,
  stepFight,
} from './fist-fight';

const DT = 1 / 30;
function plays(how: (f: Fight) => void, losses = 0, most = 120) {
  const f = newFight(losses);
  const events: FightEvent[] = [];
  while (!f.over && f.t < most) {
    how(f);
    events.push(...stepFight(f, DT));
  }
  return { f, events };
}
/** Ducks once he has shown it for a while, hits in between, and uses the big one. */
const wise = (f: Fight) => {
  if (canFinish(f) && (f.him.last || f.him.s > 1.2)) finish(f);
  else if (f.him.act === 'shows' && f.him.s > SWINGS[f.him.swing].shows - 0.1) duck(f);
  else if (f.him.act !== 'shows' || f.him.s < 0.2) punch(f);
};
const until = (f: Fight, act: Fight['him']['act']) => {
  for (let i = 0; i < 900 && f.him.act !== act; i++) stepFight(f, DT);
};

describe('the fight', () => {
  it('is won in good time by whoever ducks and hits', () => {
    const { f, events } = plays(wise);
    expect(f.over).toBe('won');
    expect(f.t).toBeGreaterThan(8);
    expect(f.t).toBeLessThan(45);
    expect(f.you.life).toBeGreaterThan(60);
    expect(f.him.act).toBe('down');
    expect(events.at(-1)).toEqual({ type: 'over', won: true });
  });
  it('ends with the big one, and only with it', () => {
    const { events } = plays(wise);
    const last = events.filter((e) => e.type === 'hit').at(-1);
    expect(last).toMatchObject({ punch: 'haymaker', hard: 1 });
    const { f } = plays((g) => {
      if (g.him.act === 'shows' && g.him.s > 0.6) duck(g);
      else punch(g);
    });
    expect(f.over).toBeNull();
    expect(f.him.life).toBeGreaterThan(0);
  });
  it('is lost by whoever does nothing, later each time, for he takes more time', () => {
    const [a, b] = [plays(() => {}), plays(() => {}, 3)];
    expect(a.f.over).toBe('lost');
    expect(b.f.t).toBeGreaterThan(a.f.t * 1.2);
  });
  it('is lost by whoever only hits', () => {
    const { f } = plays((g) => {
      if (canFinish(g)) finish(g);
      else punch(g);
    });
    expect(f.you.life).toBeLessThan(70);
  });
  it('throws four different punches in a row, and begins again after a rest', () => {
    const { events } = plays((f) => punch(f), 0, 1.7);
    const names = events.flatMap((e) => (e.type === 'hit' ? [e.punch] : []));
    expect(names.slice(0, 4)).toEqual(PUNCHES.map((p) => p.id));
    const f = newFight();
    punch(f);
    for (let i = 0; i < 40; i++) stepFight(f, DT);
    punch(f);
    expect(f.you.act).toBe('jab');
  });
});

describe('each move', () => {
  it('hurts more once he reels than through his fists', () => {
    const hit = (act: Fight['him']['act']) => {
      const f = newFight();
      f.him.act = act;
      f.him.waits = 9;
      punch(f);
      for (let i = 0; i < 6; i++) stepFight(f, DT);
      return 100 - f.him.life;
    };
    expect(hit('reels')).toBeGreaterThan(hit('guards') * 3);
  });
  it('lets him swing at nothing when you duck in time, and he reels', () => {
    const f = newFight();
    until(f, 'swings');
    expect(duck(f)).toBe(true);
    const events = Array.from({ length: 8 }, () => stepFight(f, DT)).flat();
    expect(events).toContainEqual({ type: 'missed' });
    expect(f.you.life).toBe(100);
    expect(canFinish(f)).toBe(true);
  });
  it('hits you when you duck too early', () => {
    const f = newFight();
    until(f, 'shows');
    duck(f);
    until(f, 'after');
    expect(f.you.life).toBeLessThan(100);
  });
  it('the big one waits for its moment', () => {
    const f = newFight();
    expect(finish(f)).toBe(false);
    f.him.act = 'reels';
    expect(finish(f)).toBe(true);
    expect(duck(f)).toBe(false);
  });
  it('a punch asked for too early follows at once', () => {
    const f = newFight();
    punch(f);
    stepFight(f, DT);
    expect(punch(f)).toBe(false);
    for (let i = 0; i < 11; i++) stepFight(f, DT);
    expect(f.you.act).toBe('cross');
  });
  it('whoever does not finish him gets him back', () => {
    const f = newFight();
    Object.assign(f.him, { act: 'reels', last: true, life: 14 });
    until(f, 'guards');
    expect(f.him.last).toBe(false);
    expect(f.him.life).toBeGreaterThan(14);
  });
  it('nothing more happens once it is over', () => {
    const { f } = plays(wise);
    expect(punch(f)).toBe(false);
    expect(duck(f)).toBe(false);
    expect(finish(f)).toBe(false);
    expect(stepFight(f, DT)).toEqual([]);
  });
});

describe('what it tells you', () => {
  it('says what helps now, and is quiet else', () => {
    const f = newFight();
    expect(fightHint(f)).toMatch(/Punch/);
    f.him.act = 'shows';
    expect(fightHint(f)).toMatch(/Duck/);
    f.him.act = 'reels';
    expect(fightHint(f)).toMatch(/reels/);
    f.him.last = true;
    expect(fightHint(f)).toMatch(/everything/);
    Object.assign(f, { t: 20 });
    f.him.act = 'guards';
    expect(fightHint(f)).toBe('');
    f.over = 'won';
    expect(fightHint(f)).toBe('');
  });
});
