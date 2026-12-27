import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { robotHead } from './head';
import { HEADS } from './recipes';
import { MOUTHED } from './skulls';

describe('the heads he was shown', () => {
  it('are numbered from 1, and no two are the same', () => {
    expect(HEADS.map((h) => h.id)).toEqual(HEADS.map((_, i) => i + 1));
    expect(
      new Set(HEADS.map((h) => `${h.skull} ${h.face} ${h.ears} ${h.jaw} ${h.glass} ${h.tops}`))
        .size,
    ).toBe(HEADS.length);
  });

  it('stay simple: at most one mouth and a brush on top, red for nobody', () => {
    for (const h of HEADS) {
      if ((MOUTHED as readonly string[]).includes(h.skull)) expect(h.jaw).toBeUndefined();
      for (const top of h.tops ?? [])
        expect(['brush', 'brownBrush', 'bulb', 'valve']).toContain(top);
    }
  });

  it('gives the rebels the round ears and the old paints, and nobody a cracked face', () => {
    const later = HEADS.filter((h) => h.id >= 23 && h.id <= 34);
    expect(later).toHaveLength(12);
    for (const h of later) {
      expect(h.group).toBe('rebels');
      expect(['dome', 'shell', 'pebble', 'cushion']).toContain(h.ears);
      expect(['ochre', 'yellow', 'white', 'whiteRed', 'green', 'greenYellow']).toContain(h.tone);
    }
    expect(HEADS.map((h) => h.face)).not.toContain('crack');
  });

  it('gives heads 35 to 46 a mouth: six as a part, six in the shape of the head', () => {
    const later = HEADS.filter((h) => h.id >= 35 && h.id <= 46);
    expect(later.filter((h) => h.jaw)).toHaveLength(6);
    expect(later.filter((h) => (MOUTHED as readonly string[]).includes(h.skull))).toHaveLength(6);
  });

  it.each(HEADS)('$id $name is light enough for a phone', (h) => {
    const made = robotHead(h, null, false);
    let [pieces, triangles] = [0, 0];
    made.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      pieces++;
      triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3;
    });
    expect(triangles).toBeLessThan(28000);
    expect(pieces).toBeLessThan(20);
    made.dispose();
  });
});
