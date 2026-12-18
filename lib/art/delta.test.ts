import { describe, expect, it } from 'vitest';

import { DELTA, DELTA_IDS, deltaById, lineFor } from './delta';
import { MOVES } from './melee';

describe('the Delta Heroes', () => {
  it('are the seven friends, each with a title, a story, three moves, a gesture and lines', () => {
    expect(DELTA_IDS).toEqual([
      'krabir',
      'vatoctopus',
      'ahmed',
      'jim',
      'tunnel',
      'profx',
      'stephane',
    ]);
    for (const d of DELTA) {
      expect(d.title.length).toBeGreaterThan(0);
      expect(d.story.length).toBeGreaterThan(80);
      expect(d.moves).toHaveLength(3);
      expect(d.moves).toContain(d.funny);
      for (const m of d.moves) expect(MOVES[m]).toBeDefined();
      expect(MOVES[d.intro]).toBeDefined();
      for (const when of ['enter', 'special', 'hit', 'hurt'] as const)
        expect(d.lines[when].length).toBeGreaterThan(1);
      expect(d.hp).toBeGreaterThan(300);
    }
  });

  it('makes Stéphane le Malicieux an electric wizard', () => {
    const s = deltaById('stephane');
    expect(s.title).toBe('Stéphane le Malicieux');
    expect(s.moves).toEqual(['chord', 'riff', 'solo']);
    expect(MOVES.riff.shot?.kind).toBe('spark');
  });

  it('makes Krabir slow enough to walk away from, with crab puns', () => {
    const k = deltaById('krabir');
    expect(k.speed).toBeLessThan(2);
    expect(k.lines.enter).toContain('Serre-moi la pince !');
    expect(k.story.startsWith("L'homme crabe")).toBe(true);
    expect(k.intro).toBe('rave');
  });

  it('gives Ahmed golden guards', () => {
    expect(deltaById('ahmed').goldenGuards).toBe(true);
    expect(deltaById('jim').goldenGuards).toBeFalsy();
  });

  it('gives Krabir his own line and his crabs', () => {
    const k = deltaById('krabir');
    expect(k.title).toBe('Krabir the Crab Man');
    expect(k.lines.special).toContain('Je suis le craaaaabe !!');
    expect(k.helpers.filter((h) => h === 'crab:small')).toHaveLength(3);
    expect(k.helpers).toContain('crab:big');
  });

  it('makes Jim Bittar a beer-throwing owl', () => {
    const j = deltaById('jim');
    expect(j.model).toBe('owl');
    expect(j.moves.some((m) => MOVES[m].shot?.kind === 'beer')).toBe(true);
  });

  it('falls back to Krabir for an unknown name', () => {
    expect(deltaById('nobody').id).toBe('krabir');
  });

  it('says his lines in turn', () => {
    const { lines } = deltaById('krabir');
    expect(lineFor('krabir', 0)).toBe(lines.special[0]);
    expect(lineFor('krabir', lines.special.length)).toBe(lines.special[0]);
    expect(lineFor('krabir', 1, 'hurt')).toBe(lines.hurt[1]);
    expect(lineFor('krabir', 0, 'enter')).toBe(lines.enter[0]);
  });
});
