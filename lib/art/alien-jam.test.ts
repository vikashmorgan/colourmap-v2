import { describe, expect, it } from 'vitest';
import {
  HARMONY,
  type Happening,
  HEART,
  HOLD,
  Jam,
  LOOP,
  notesOf,
  ORB,
  PARTS,
  pull,
  SPAN,
  TURNS,
} from './alien-jam';

const play = (jam: Jam, secs: number, dt = 1 / 30) => {
  const all: Happening[] = [];
  for (let t = 0; t < secs; t += dt) {
    jam.step(dt);
    all.push(...jam.tell());
  }
  return all;
};
const sung = (n: Happening) => (n.kind === 'on' || n.kind === 'slide' ? [n] : []);

describe('how the aliens play together', () => {
  it('goes round its chords in order, and the heart beats on', () => {
    const jam = new Jam(1);
    const all = play(jam, HOLD * LOOP.length + 1);
    const chords = all.flatMap((n) => (n.kind === 'chord' ? [n.nr] : []));
    expect(chords).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0]);
    const hearts = all.filter((n) => n.kind === 'heart');
    expect(hearts.length).toBe(Math.floor((HOLD * LOOP.length + 1) / HEART) + 1);
    expect(jam.round).toBeLessThan(0.05);
  });

  it('gives everybody a solo, and leaves air between them', () => {
    const jam = new Jam(4);
    const heard = new Set<number>();
    let quiet = 0;
    for (let t = 0; t < 180; t += 0.05) {
      jam.step(0.05);
      for (const n of jam.tell()) if (n.kind === 'on') heard.add(n.who);
      if (jam.playing.every((p) => !p.on)) quiet += 0.05;
    }
    expect([...heard].sort()).toEqual([...PARTS.keys()]);
    expect(quiet).toBeGreaterThan(20);
    expect(quiet).toBeLessThan(140);
  });

  it('only sings notes that sit well on the chord, in the range of each', () => {
    const jam = new Jam(9);
    for (let t = 0; t < 200; t += 0.05) {
      jam.step(0.05);
      for (const n of jam.tell().flatMap(sung)) {
        expect(notesOf(n.who, jam.nr)).toContain(n.midi);
        expect(n.midi).toBeGreaterThanOrEqual(PARTS[n.who].low);
        expect(n.midi).toBeLessThanOrEqual(PARTS[n.who].low + SPAN);
      }
    }
  });

  it('answers in the mirror: the pair across sings after the first', () => {
    const all = play(new Jam(2), 12);
    const [first, second] = TURNS[0];
    const on = (who: number) => all.find((n) => n.kind === 'on' && n.who === who)?.at ?? -1;
    expect(on(first)).toBeGreaterThan(0);
    expect(on(second)).toBeGreaterThan(on(first));
  });

  it('is yours while you hold one of them: the others stop, then leave you air', () => {
    const jam = new Jam(2);
    play(jam, 6);
    jam.take(3, 0.2, 0.5);
    const low = jam.playing[3].midi;
    jam.slide(3, 0.9, 0.9);
    expect(jam.playing[3].midi).toBeGreaterThan(low);
    play(jam, 5);
    expect(jam.playing.map((p) => p.on)).toEqual(PARTS.map((_, i) => i === 3));
    jam.leave(3);
    expect(jam.tell()).toContainEqual(expect.objectContaining({ kind: 'off', who: 3 }));
    expect(play(jam, 2.5).some((n) => n.kind === 'on')).toBe(false);
    expect(play(jam, 4).some((n) => n.kind === 'on')).toBe(true);
    // Sliding or leaving somebody you do not hold does nothing.
    jam.slide(ORB, 0.5, 0.5);
    jam.leave(ORB);
    expect(jam.playing[ORB].on).toBe(false);
  });

  it('stays on the chord you hold, and what you sing follows it', () => {
    const jam = new Jam(2);
    play(jam, 1);
    jam.take(0, 1, 0.5);
    jam.press(5);
    expect(jam.tell()).toContainEqual(expect.objectContaining({ kind: 'chord', nr: 5 }));
    play(jam, HOLD * 2);
    expect(jam.nr).toBe(5);
    expect(HARMONY[LOOP[5]].slide).toContain(Math.round(jam.playing[0].midi) % 12);
    jam.press(null);
    play(jam, HOLD + 0.1);
    expect(jam.nr).toBe(6);
    expect(jam.standing()).toEqual([expect.objectContaining({ kind: 'chord', nr: 6 })]);
  });

  it('pulls a finger towards the notes, and never past the ends', () => {
    const notes = [60, 64, 67];
    expect(pull(notes, -1)).toBe(60);
    expect(pull(notes, 2)).toBe(67);
    expect(pull(notes, 1 / 7)).toBeCloseTo(60, 0);
    let before = 0;
    for (let x = 0; x <= 1; x += 0.05) {
      expect(pull(notes, x)).toBeGreaterThanOrEqual(before);
      before = pull(notes, x);
    }
  });
});
