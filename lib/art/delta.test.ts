import { describe, expect, it } from 'vitest';

import { BOSS_EVERY, bossForWave, DELTA, DELTA_IDS, deltaById, lineFor } from './delta';
import { MOVES } from './melee';

describe('the Delta Heroes', () => {
  it('are the six friends, each with a title, three moves and French lines', () => {
    expect(DELTA_IDS).toEqual(['krabir', 'vatoctopus', 'ahmed', 'jim', 'tunnel', 'profx']);
    for (const d of DELTA) {
      expect(d.title.length).toBeGreaterThan(0);
      expect(d.moves).toHaveLength(3);
      expect(d.moves).toContain(d.funny);
      for (const m of d.moves) expect(MOVES[m]).toBeDefined();
      expect(d.lines.length).toBeGreaterThan(0);
      expect(d.hp).toBeGreaterThan(300);
    }
  });

  it('gives Krabir his own line and his crabs', () => {
    const k = deltaById('krabir');
    expect(k.title).toBe('Krabir the Crab Man');
    expect(k.lines).toContain('Je suis le craaaaabe !!');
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

  it('takes turns on boss waves, tougher each time round', () => {
    const chosen = ['krabir', 'jim'] as const;
    expect(bossForWave(BOSS_EVERY - 1, chosen)).toBeNull();
    expect(bossForWave(5, chosen)).toEqual({ id: 'krabir', round: 0 });
    expect(bossForWave(10, chosen)).toEqual({ id: 'jim', round: 0 });
    expect(bossForWave(15, chosen)).toEqual({ id: 'krabir', round: 1 });
    expect(bossForWave(5, [])).toBeNull();
  });

  it('says his lines in turn', () => {
    const lines = deltaById('krabir').lines;
    expect(lineFor('krabir', 0)).toBe(lines[0]);
    expect(lineFor('krabir', lines.length)).toBe(lines[0]);
  });
});
