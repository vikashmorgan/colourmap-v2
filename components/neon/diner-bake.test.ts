import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readFolk } from '@/components/canyon/folk-pack';
import { bakeDiner } from './diner-bake';
import { DINERS, DINERS_FILE, EYE_STEPS } from './diners';

const raw = readFileSync(`public${DINERS_FILE}`);
const file = readFolk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);

describe('drawing the diners for the file', () => {
  // When this fails, their looks have changed: run `bun scripts/bake-street-diners.ts`.
  it.each(DINERS.map((d) => [d.who, d] as const))('the file still shows %s as they are', (_, d) => {
    for (const s of bakeDiner(d, ['far'])) {
      const kept = file.get(s.key);
      expect(kept?.move.length, s.key).toBe(s.move.length);
      const middle = (of?: Float32Array) =>
        [...(of ?? [])].reduce((a, b) => a + Math.min(1, b), 0) / s.move.length;
      expect(middle(kept?.colour)).toBeCloseTo(middle(s.colour), 1);
      expect(middle(kept?.position)).toBeCloseTo(middle(s.position), 1);
    }
  });

  it('keeps eyes with a pupil and an iris, and a neck under every head', () => {
    for (const { who } of DINERS) {
      const eye = [...(file.get(`${who} head near`)?.move ?? [])].filter((m) => m > 0);
      expect(Math.min(...eye)).toBeLessThan(0.5 * EYE_STEPS);
      expect(Math.max(...eye)).toBeGreaterThan(EYE_STEPS);
      const neck = file.get(`${who} neck near`)?.position[1] ?? 0;
      expect(neck).toBeGreaterThan(0.9);
      expect(neck).toBeLessThan(2);
    }
  });

  it('is small enough to fetch while you look round', () => {
    expect(raw.length).toBeLessThan(3_300_000);
  });
});
