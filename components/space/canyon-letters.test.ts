import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { besideCanyon, CANYON_START, canyonProfile, onCanyon } from '@/lib/art/space-canyon-land';
import { HUNG, lettersView, START_WORD } from './canyon-letters';
import { CYRILLIC } from './cyrillic';

/** Every corner of what is lit: along from the line, to the left, and over the way. */
function lit(): { along: number; off: number; up: number }[] {
  const v = lettersView();
  v.updateMatrixWorld(true);
  const out: { along: number; off: number; up: number }[] = [];
  const p = new THREE.Vector3();
  v.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.geometry instanceof THREE.InstancedBufferGeometry) return;
    const at = o.geometry.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
      const { s, off } = onCanyon(p.x, p.z);
      const up = p.y - MARS_GROUND - canyonProfile(CANYON_START, 0);
      out.push({ along: s - CANYON_START, off, up });
    }
  });
  return out;
}

describe('the neon word over the start', () => {
  it('says Cosmos in Russian letters, each of which can be drawn', () => {
    expect(START_WORD).toBe('\u041a\u041e\u0421\u041c\u041e\u0421');
    for (const c of START_WORD) expect(CYRILLIC[c]?.length).toBeGreaterThan(2);
  });

  it('hangs in the middle of the gate, over everybody who rides under it', () => {
    const all = lit();
    expect(all.length).toBeGreaterThan(500);
    const offs = all.map((q) => q.off);
    expect(Math.abs(Math.max(...offs) + Math.min(...offs))).toBeLessThan(3);
    expect(Math.max(...offs)).toBeGreaterThan(25);
    expect(Math.min(...all.map((q) => q.up))).toBeGreaterThan(HUNG.up - 3);
    for (const q of all) expect(Math.abs(q.along)).toBeLessThan(HUNG.before + 5);
    // The way there is where the gate stands.
    expect(onCanyon(...besideCanyon(CANYON_START, 0)).s).toBeCloseTo(CANYON_START, 0);
  });
});
