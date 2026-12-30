import { describe, expect, it } from 'vitest';
import { type CoverEvent, newCoverFight } from './cover-fight';
import { leftOf } from './cover-ground';
import { coverCue } from './cover-sound';

describe('what the way up sounds like', () => {
  const d = newCoverFight(1);
  const by = (kind: string) => d.robots.find((r) => r.kind === kind)?.id ?? -1;

  it('gives the rifle and the drum gun their own voices', () => {
    d.bolts = [
      { id: 1, at: [0, 0, 0], dir: [0, 0, 1], left: 1, by: by('hat'), harm: 1 },
      { id: 2, at: [0, 0, 0], dir: [0, 0, 1], left: 1, by: by('mask'), harm: 1 },
    ];
    expect(coverCue({ type: 'bolt', id: 1, from: [0, 0, 0] }, d)?.kind).toBe('rifle');
    expect(coverCue({ type: 'bolt', id: 2, from: [0, 0, 0] }, d)?.kind).toBe('drum');
  });

  it('is quieter from far away, and comes from its own side', () => {
    const l = leftOf(d.you.aim.yaw);
    const chip = (far: number) =>
      coverCue({ type: 'chip', at: [d.you.pos[0] + l[0] * far, 0, d.you.pos[1] + l[1] * far] }, d);
    expect(chip(8)?.pan).toBeLessThan(-0.9);
    expect(chip(-8)?.pan).toBeGreaterThan(0.9);
    expect(chip(40)?.gain).toBeLessThan((chip(8)?.gain ?? 0) / 2);
  });

  it('has a sound for all that matters', () => {
    const id = d.robots[0].id;
    const all: CoverEvent[] = [
      { type: 'shot', from: [0, 0, 0], to: [0, 0, 1], hit: false },
      { type: 'hit', id, part: 'head', at: [0, 0, 0], broke: true },
      { type: 'hit', id, part: 'head', at: [0, 0, 0], broke: false },
      { type: 'hit', id, part: 'heart', at: [0, 0, 0], broke: false, fist: true },
      { type: 'shot', from: [0, 0, 0], to: [0, 0, 1], hit: true, big: true },
      { type: 'hit', id, part: 'heart', at: [0, 0, 0], broke: false, big: true },
      { type: 'slide' },
      { type: 'swing' },
      { type: 'hums' },
      { type: 'opens' },
      { type: 'armed' },
      { type: 'crash', id, at: [0, 0, 0] },
      { type: 'leap', id },
      { type: 'land', id },
      { type: 'hurt', from: [0, 0, 0] },
      { type: 'cover' },
      { type: 'fill' },
      { type: 'freeze', on: true },
      { type: 'freeze', on: false },
      { type: 'pick', n: 1 },
      { type: 'stage', name: 'x' },
      { type: 'clear' },
    ];
    expect(new Set(all.map((e) => coverCue(e, d)?.kind)).size).toBe(all.length);
    expect(coverCue({ type: 'empty' }, d)).toBeNull();
  });

  it('gives the ray gun a lighter voice than the pistol', () => {
    const shot: CoverEvent = { type: 'shot', from: [0, 0, 0], to: [0, 0, 1], hit: false };
    const [pistol, laser] = [newCoverFight(1), newCoverFight(2)].map((f) => coverCue(shot, f));
    expect([pistol?.kind, laser?.kind]).toEqual(['gun', 'laser']);
    expect(laser?.gain).toBeLessThan(pistol?.gain ?? 0);
  });
});
