import { describe, expect, it, vi } from 'vitest';
import { readFolk } from '@/components/canyon/folk-pack';
import { PARTY_CAST } from './party-cast';
import { LIMBS, loadParty, packParty, partyFile, shapeOf, unpackParty } from './party-shape';

describe('a robot as one shape', () => {
  const officer = shapeOf(PARTY_CAST.officer(), 'far');

  it('knows its joints, the two halves of a coat among them', () => {
    expect(officer.rest).toHaveLength(LIMBS + 2);
    expect(shapeOf(PARTY_CAST.hound(), 'far').rest).toHaveLength(LIMBS);
    const { skinIndex, skinWeight, position } = officer.geometry.attributes;
    let top = 0;
    for (let i = 0; i < position.count; i++) {
      expect(skinIndex.getX(i)).toBeLessThan(officer.rest.length);
      expect(skinWeight.getX(i) + skinWeight.getY(i)).toBeCloseTo(1);
      top = Math.max(top, position.getY(i));
    }
    // A man's height, his cap with it.
    expect(top).toBeGreaterThan(1.6);
    expect(top).toBeLessThan(2.3);
  });

  it('comes out of the file as it went in', async () => {
    const buf = packParty(officer);
    const back = unpackParty(readFolk(buf));
    expect(back.long).toEqual(officer.long);
    const [a, b] = [officer, back].map((s) => s.geometry.attributes.position.array);
    expect(a.length).toBe(b.length);
    for (let i = 0; i < a.length; i += 97) expect(b[i]).toBeCloseTo(a[i], 3);
    back.rest.forEach((r, i) => {
      r.forEach((x, k) => {
        expect(x).toBeCloseTo(officer.rest[i][k], 4);
      });
    });
    const get = vi.fn(async () => new Response(buf));
    vi.stubGlobal('fetch', get);
    expect((await loadParty('two lines', 'far')).size).toBe(officer.size);
    expect(get).toHaveBeenCalledWith('/models/party/two-lines-far.bin');
    vi.unstubAllGlobals();
    expect(partyFile('ram', 'near')).toBe('/models/party/ram-near.bin');
  });

  it('refuses a shape too big for the file', () => {
    const big = { ...officer, geometry: officer.geometry.clone() };
    big.geometry.setIndex(null);
    expect(() => packParty(big)).toThrow('Too big');
  });
});
