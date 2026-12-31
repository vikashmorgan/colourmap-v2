import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readFolk } from '@/components/canyon/folk-pack';
import { PARTY_CAST, PARTY_CELLS, PARTY_FILES } from './party-cast';
import { partyFile, shapeOf, unpackParty } from './party-shape';

const read = (name: string, detail: 'near' | 'far') => {
  const raw = readFileSync(`public${partyFile(name, detail)}`);
  return unpackParty(
    readFolk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer),
  );
};

describe('the robots who come to the end of a race', () => {
  it('all have their files, none of them big', () => {
    let far = 0;
    for (const { name, detail } of PARTY_FILES) {
      const path = `public${partyFile(name, detail)}`;
      expect(existsSync(path), path).toBe(true);
      const size = readFileSync(path).length;
      expect(size, path).toBeLessThan(detail === 'near' ? 520_000 : 250_000);
      if (detail === 'far') far += size;
    }
    expect(far).toBeLessThan(5_000_000);
  });

  // When this fails, their looks have changed: run `bun scripts/bake-party.ts`.
  it.each(
    PARTY_FILES.filter((f) => f.detail === 'far').map((f) => f.name),
  )('the file still shows %s as they are', (name) => {
    const [now, kept] = [shapeOf(PARTY_CAST[name](), 'far', PARTY_CELLS[name]), read(name, 'far')];
    expect(kept.geometry.attributes.position.count).toBe(now.geometry.attributes.position.count);
    expect(kept.rest).toHaveLength(now.rest.length);
    expect(kept.size).toBeCloseTo(now.size);
    const middle = (a: ArrayLike<number>) =>
      Array.from(a).reduce((sum, x) => sum + Math.min(1, x), 0) / a.length;
    for (const of of ['position', 'color'])
      expect(middle(kept.geometry.attributes[of].array)).toBeCloseTo(
        middle(now.geometry.attributes[of].array),
        2,
      );
  });
});
