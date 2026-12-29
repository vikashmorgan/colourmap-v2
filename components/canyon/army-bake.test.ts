import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARMY_NAMES } from './army';
import { bakeSoldier } from './army-bake';
import { ARMY_FILE } from './army-pack';
import { readFolk } from './folk-pack';

const raw = readFileSync(`public${ARMY_FILE}`);
const file = readFolk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);

describe('drawing the soldiers for the file', () => {
  // When this fails, their looks have changed: run `bun scripts/bake-canyon-army.ts`.
  it.each(ARMY_NAMES)('the file still shows the %s one as he is', (name) => {
    for (const s of bakeSoldier(name, ['far'])) {
      const kept = file.get(s.key);
      expect(kept?.move.length, s.key).toBe(s.move.length);
      const middle = (of?: Float32Array) =>
        [...(of ?? [])].reduce((a, b) => a + Math.min(1, b), 0) / s.move.length;
      expect(middle(kept?.colour)).toBeCloseTo(middle(s.colour), 1);
      expect(middle(kept?.position)).toBeCloseTo(middle(s.position), 1);
    }
  });

  it('is under a megabyte and a half and a bit, generals and all', () => {
    expect(raw.length).toBeLessThan(1_600_000);
  });
});
