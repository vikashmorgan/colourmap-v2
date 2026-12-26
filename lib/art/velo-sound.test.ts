import { expect, it } from 'vitest';
import type { VeloEvent } from './velo-ride';
import { veloCue } from './velo-sound';

const ear = { pos: [0, 0, 0] as [number, number, number], yaw: 0 };
const at: [number, number, number] = [0, 0, 5];

it('gives everything that happens a sound', () => {
  const all: VeloEvent[] = [
    { type: 'bell', pos: at },
    { type: 'hop' },
    { type: 'rockets' },
    { type: 'touch', pos: at, hard: 1 },
    { type: 'dig', pos: at, kind: 'scuttler' },
    { type: 'fling', pos: at, kind: 'scuttler' },
    { type: 'pop', pos: at, kind: 'brute' },
    { type: 'nip', kind: 'scuttler' },
    { type: 'wave', wave: 1, count: 3 },
    { type: 'clear', wave: 1 },
  ];
  for (const e of all) {
    const cue = veloCue(e, ear);
    expect(cue, e.type).not.toBeNull();
    expect(cue?.gain).toBeGreaterThan(0);
    expect(cue?.gain).toBeLessThanOrEqual(1);
  }
});

it('rings the bell as a high chime, and lands louder the harder it falls', () => {
  expect(veloCue({ type: 'bell', pos: at }, ear)).toMatchObject({ kind: 'chime' });
  const land = (hard: number) => veloCue({ type: 'touch', pos: at, hard }, ear)?.gain ?? 0;
  expect(land(1)).toBeGreaterThan(land(0.2));
});
