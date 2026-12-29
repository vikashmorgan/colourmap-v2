import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { jointsOf, soldierBones } from './army';
import { ARMY_FILE, hung, soldierShape } from './army-pack';
import { readFolk } from './folk-pack';

const raw = readFileSync(`public${ARMY_FILE}`);
const file = readFolk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer);

describe('the soldiers’ file', () => {
  it('keeps two joints and a share in 16 bits', () => {
    const n = hung(16, 9, 1);
    expect(n).toBeLessThan(65536);
    expect([n & 31, (n >> 5) & 31, n >> 10]).toEqual([16, 9, 63]);
  });

  it('gives a whole soldier, each point on joints there are', () => {
    const many = jointsOf(soldierBones()).length;
    for (const name of ['officer', 'third', 'marshal'] as const) {
      const g = soldierShape(file, name, 'far', 2);
      g.computeBoundingBox();
      const tall = (g.boundingBox?.max.y ?? 0) - (g.boundingBox?.min.y ?? 0);
      expect(tall).toBeGreaterThan(3.6);
      const hang = g.attributes.aHang;
      const used = new Set<number>();
      for (let i = 0; i < hang.count; i++) {
        used.add(hang.getX(i));
        expect(hang.getX(i)).toBeLessThan(many);
        expect(hang.getY(i)).toBeLessThan(many);
        expect(hang.getZ(i)).toBeGreaterThan(0.45);
      }
      // Head, both hands, both boots and both halves of the coat.
      for (const j of [2, 5, 8, 11, 14, 15, 16]) expect(used.has(j), `joint ${j}`).toBe(true);
    }
  });

  it('pins medals on the generals only, and only from near', () => {
    expect([...file.keys()].filter((k) => k.includes('medals'))).toEqual(['general medals near']);
    const count = (level: 'near' | 'far') =>
      soldierShape(file, 'marshal', level).attributes.position.count;
    const parts = (level: string) =>
      [`general body ${level}`, `marshal head ${level}`].reduce(
        (n, k) => n + (file.get(k)?.move.length ?? 0),
        0,
      );
    expect(count('near')).toBeGreaterThan(parts('near'));
    expect(count('far')).toBe(parts('far'));
  });

  it('says so when somebody is missing', () => {
    expect(() => soldierShape(new Map(), 'first', 'near')).toThrow('no first body near');
  });
});
