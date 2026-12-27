import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildRebel } from '@/components/mothership/rebels';
import { NEON_FOLK } from './neon-folk';

vi.setConfig({ testTimeout: 60_000 });

const all = [...NEON_FOLK.pirate, ...NEON_FOLK.outpost];

describe('the robots of the Pirate town and the outpost', () => {
  it('has no two alike', () => {
    const looks = all.map(({ choice }) => JSON.stringify([choice.head, choice.torso, choice.coat]));
    expect(new Set(looks).size).toBe(all.length);
    expect(new Set(all.map((f) => f.name)).size).toBe(all.length);
    expect(new Set(all.map((f) => f.manner.late)).size).toBe(all.length);
  });

  it('gives each of them one bar of light for eyes and an officer’s open coat', () => {
    for (const { choice, name } of all) {
      expect(choice.head?.face, name).toBe('neonBar');
      // Neon between red and orange, not nearly white.
      const tone = choice.head?.tone;
      const { r, g, b } = new THREE.Color((typeof tone === 'object' && tone.light) || '#fff');
      expect(r, name).toBe(1);
      expect(g, name).toBeLessThan(0.1);
      expect(b, name).toBeLessThan(0.03);
      expect(choice.coat?.kind, name).toBe('officer');
      expect(choice.long, name).toBeGreaterThan(0.5);
    }
  });

  it('builds them on two legs, with a light and a coat', () => {
    const { kind, choice } = NEON_FOLK.outpost[0];
    const r = buildRebel(kind, null, choice, false);
    const parts = new Set<string>();
    let lit = 0;
    r.group.traverse((o) => {
      if (o.userData.part) parts.add(o.userData.part.split(' ')[0]);
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial) lit++;
    });
    expect(parts).toContain('coat');
    expect(parts).toContain('tail');
    expect(lit).toBeGreaterThan(0);
    r.dispose();
  });
});
