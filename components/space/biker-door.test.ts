import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bikerDoor } from './biker-door';
import { TownForge } from './town-kit';

const forge = () =>
  new TownForge(
    { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
    { neon: ['#ff9440', 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
  );

describe('the way into the bikers’ bar', () => {
  const f = forge();
  f.at(20, 0, 5, 0, () => bikerDoor(f));

  it('stands three bikes before it, drawn only from near, in few pieces', () => {
    const near = f.alive.find((o) => o.name === 'bikes') as THREE.LOD;
    expect(near.position.x).toBeCloseTo(20);
    const row = near.levels[0].object;
    expect(row.children).toHaveLength(3);
    expect(near.levels[1].distance).toBeGreaterThan(40);
    let [n, pieces] = [0, 0];
    row.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      pieces++;
      n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    });
    expect(pieces).toBeLessThan(70);
    expect(n).toBeLessThan(220_000);
    for (const b of row.children) expect(b.position.x).toBeGreaterThan(3);
  });

  it('lights the sand before the hole and the sign', () => {
    const lamps = f.spills.map((s) => s.at);
    expect(lamps.some((p) => p.y < 5 && Math.abs(p.z - 5) < 1)).toBe(true);
    expect(lamps.some((p) => p.y > 6)).toBe(true);
  });
});
