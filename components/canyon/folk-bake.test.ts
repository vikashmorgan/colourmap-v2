import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { FolkName } from './folk';
import { bakeOne } from './folk-bake';
import { FOLK_FILE, FOLK_POSES, readFolk } from './folk-pack';

const raw = readFileSync(`public${FOLK_FILE}`);
const file = readFolk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);

describe('drawing the canyon people for the file', () => {
  // When this fails, their looks have changed: run `bun scripts/bake-canyon-folk.ts`.
  it.each(Object.keys(FOLK_POSES) as FolkName[])('the file still shows %s as he is', (name) => {
    const now = bakeOne(name, ['far']);
    expect(now).toHaveLength(2 + FOLK_POSES[name].length);
    for (const s of now) {
      const kept = file.get(s.key);
      expect(kept?.move.length, s.key).toBe(s.move.length);
      // Lamps are brighter than a file of colours can say; the game lights them itself.
      const middle = (of?: Float32Array) =>
        [...(of ?? [])].reduce((a, b) => a + Math.min(1, b), 0) / s.move.length;
      expect(middle(kept?.colour)).toBeCloseTo(middle(s.colour), 1);
      expect(middle(kept?.position)).toBeCloseTo(middle(s.position), 1);
    }
  });
});
