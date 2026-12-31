import { describe, expect, it } from 'vitest';
import {
  COATS,
  CUP_GIVEN,
  castFor,
  cupAt,
  finaleShots,
  fiveAt,
  GROWN,
  goldAt,
  lengthFor,
  nowOf,
  onStage,
  onWay,
  PARTS,
  PODIUM,
  partsFor,
  STEPS,
  startOf,
  VIEWS,
} from './race-finale';
import { APART } from './race-party';
import { TRACKS } from './race-track';
import { droneAt, lengthOf } from './space-race-opening';

const who = (place: number, role: string, t: number) => {
  const a = castFor(place).find((x) => x.role === role);
  if (!a) throw new Error(role);
  return nowOf(a, t);
};
const gap = (a: { at: number[] }, b: { at: number[] }) =>
  Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]);

describe('the end of a race', () => {
  it('brings your team only when you win, and the podium always', () => {
    expect(partsFor(1)).toEqual(['run', 'hug', 'dance', 'ring', 'podium', 'cup']);
    for (const place of [2, 3, 5]) expect(partsFor(place)).toEqual(['podium', 'cup']);
    expect(startOf(1, 'podium')).toBeCloseTo(11.8);
    expect(startOf(2, 'podium')).toBe(0);
    // A part that is not shown comes after the end.
    expect(startOf(2, 'hug')).toBe(lengthFor(2));
  });

  it('has your team run to you and take you in their arms', () => {
    const [you, mate] = [who(1, 'you', 0), who(1, 'mate0', 0)];
    expect(gap(you, mate)).toBeGreaterThan(12);
    const t = PARTS.run + 1;
    const [held, holds] = [who(1, 'you', t), who(1, 'mate0', t)];
    expect(gap(held, holds)).toBeCloseTo(APART.hug * GROWN, 2);
    expect(held.with).toBe('mate0');
    expect(holds.with).toBe('you');
    // Face to face.
    expect(Math.abs(Math.cos(held.face - holds.face) + 1)).toBeLessThan(0.01);
    expect(who(1, 'mate1', t).with).toBe('mate2');
  });

  it('strikes hands at the moment you hear it', () => {
    const t = fiveAt(1) as number;
    expect(who(1, 'you', t).gesture.hands[1]?.on).toBe('between');
    expect(who(1, 'mate0', t).gesture.hands[1]?.on).toBe('between');
    expect(gap(who(1, 'you', t), who(1, 'mate0', t))).toBeCloseTo(APART.five * GROWN, 1);
    expect(fiveAt(2)).toBeNull();
  });

  it('never jumps from place to place inside a part', () => {
    for (const place of [1, 2])
      for (const a of castFor(place)) {
        let was = nowOf(a, a.cues[0].from);
        for (let t = a.cues[0].from; t < lengthFor(place) + 3; t += 1 / 30) {
          const now = nowOf(a, t);
          if (!onStage(a.role, place, t)) continue;
          expect(gap(now, was), `${a.role} ${t}`).toBeLessThan(0.45);
          was = now;
        }
      }
  });

  it('puts the three winners on their steps, and their teams on the ground before them', () => {
    const t = startOf(1, 'podium') + 1;
    for (const { place, left, high } of STEPS) {
      const w = who(1, `winner${place}`, t);
      expect(w.up).toBe(high);
      expect(w.at[1]).toBeCloseTo(left);
    }
    const fans = castFor(1).filter((a) => a.role.startsWith('fan'));
    expect(fans).toHaveLength(10);
    expect(castFor(1, true).filter((a) => a.role.startsWith('fan'))).toHaveLength(7);
    const spots = fans.map((a) => nowOf(a, t));
    for (const [i, s] of spots.entries()) {
      expect(s.up).toBe(0);
      expect(s.at[0]).toBeGreaterThan(PODIUM.at[0] + PODIUM.deep / 2);
      for (const o of spots.slice(i + 1)) expect(gap(s, o)).toBeGreaterThan(1.4);
    }
  });

  it('shows the party or the podium, never both', () => {
    const cut = startOf(1, 'podium');
    expect(onStage('you', 1, cut - 0.1)).toBe(true);
    expect(onStage('winner1', 1, cut - 0.1)).toBe(false);
    expect(onStage('you', 1, cut)).toBe(false);
    expect(onStage('fan10', 1, cut)).toBe(true);
    expect(onStage('winner2', 2, 0)).toBe(true);
  });

  it('gives the cup from one to the other, then the gold flies', () => {
    expect(cupAt(1, 3)).toBeNull();
    expect(cupAt(2, CUP_GIVEN - 0.1)).toEqual({ given: 0 });
    expect(cupAt(2, CUP_GIVEN + 0.5)).toEqual({ given: 1 });
    expect(goldAt(2, PARTS.podium)).toBeNull();
    expect(goldAt(2, lengthFor(2))).toBeGreaterThan(3);
  });

  it('ends with the knee dance when the Russians have won, all in one line and one time', () => {
    expect(partsFor(1, true).at(-1)).toBe('knee');
    expect(partsFor(3, true)).toEqual(['podium', 'cup', 'knee']);
    expect(lengthFor(2, true) - lengthFor(2)).toBeCloseTo(PARTS.knee);
    for (const phone of [false, true]) {
      const cast = castFor(2, phone, true);
      const line = cast.filter((a) => /^(fan1|guard)/.test(a.role));
      expect(line).toHaveLength(phone ? 7 : 8);
      const t = lengthFor(2) + 3.3;
      const all = line.map((a) => nowOf(a, t));
      // The long coats clap at the ends, the others dance as one.
      const coats = line.map((a) => /^fan1/.test(a.role) && Number(a.role[4]) < COATS);
      const dancers = all.filter((_, i) => !coats[i]);
      expect(dancers).toHaveLength(phone ? 5 : 6);
      const farOut = Math.max(...dancers.map((a) => Math.abs(a.at[1])));
      for (const [i, one] of all.entries()) {
        if (coats[i]) expect(Math.abs(one.at[1])).toBeGreaterThan(farOut);
        else expect(one.gesture).toEqual(dancers[0].gesture);
        expect(one.face).toBeCloseTo(0);
        for (const o of all.slice(i + 1)) expect(gap(one, o)).toBeGreaterThan(2.3);
      }
      // Side by side, with no place left empty.
      const left = dancers.map((a) => a.at[1]).sort((a, b) => a - b);
      for (let i = 1; i < left.length; i++) expect(left[i] - left[i - 1]).toBeCloseTo(2.9);
      // The others give the beat, and the cup stays up.
      const act = (role: string) => cast.find((a) => a.role === role)?.cues.at(-1)?.act;
      expect([act('fan20'), act('winner1'), act('giver')]).toEqual(['clap', 'cup', 'clap']);
    }
    expect(castFor(2).some((a) => a.role.startsWith('guard'))).toBe(false);
    expect(finaleShots(2, true).at(-1)?.id).toBe('knee');
  });

  it('has you and your soldiers dance it too when you are the Russian who won', () => {
    const t = startOf(1, 'ring') - 0.6;
    const [you, mate, officer, inCoat] = (
      [
        ['you', false],
        ['mate3', false],
        ['mate0', false],
        ['you', true],
      ] as const
    ).map(([role, coated]) => {
      const a = castFor(1, false, true, coated).find((x) => x.role === role);
      if (!a) throw new Error(role);
      return nowOf(a, t).gesture;
    });
    expect(you).toEqual(mate);
    expect(you.pose.legs.some((l) => l[2] > 1.2)).toBe(true);
    // Nobody in a long coat goes down.
    for (const g of [officer, inCoat]) expect(g.pose.legs.every((l) => l[2] < 0.7)).toBe(true);
  });

  it('is seen by a drone that stays before the line, over the ground and out of everybody', () => {
    expect(onWay([10, 3, 2])).toEqual([-10, -3, 2]);
    for (const place of [1, 2]) {
      const shots = finaleShots(place);
      expect(lengthOf(shots)).toBeCloseTo(lengthFor(place));
      for (const track of Object.values(TRACKS))
        for (let t = 0; t < lengthFor(place); t += 0.25)
          expect(droneAt(track, shots, t)?.eye.every(Number.isFinite)).toBe(true);
    }
    for (const keys of Object.values(VIEWS))
      for (const k of keys) expect(k.from[0]).toBeGreaterThan(5);
  });
});
