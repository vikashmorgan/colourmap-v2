import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RING, ringOf } from '@/lib/art/rebel-plan';
import { TownForge } from './town-kit';
import { liquid, liquidWorks, WHEELS } from './town-liquid';

const g = liquid();
const find = (name: string) => g.getObjectByName(name) as THREE.Mesh;

describe('the red liquid', () => {
  it('runs round the town in glass, over your head', () => {
    const p = find('liquid').geometry.attributes.position;
    let round = 0;
    for (let i = 0; i < p.count; i++) {
      const { r, deg } = ringOf(p.getX(i), p.getZ(i));
      if (Math.abs(r - RING.pipe) > 2 || p.getY(i) < 10) continue;
      if (deg > 130 && deg < 320) round++;
    }
    expect(round).toBeGreaterThan(1000);
  });

  it('carries how far along the glass it is, so that it flows', () => {
    const { uv, aRun } = find('liquid').geometry.attributes;
    expect(aRun.count).toBe(uv.count);
    let far = 0;
    for (let i = 0; i < uv.count; i++) far = Math.max(far, uv.getX(i));
    expect(far).toBeGreaterThan(500);
  });

  it('is red', () => {
    const { x, y } = (find('liquid').material as THREE.ShaderMaterial).uniforms.uBody.value;
    expect(x).toBeGreaterThan(y * 10);
  });

  it('is pumped: a wheel turns and its rod goes up and down', () => {
    const [wheel, rod] = [find('wheel'), find('wind-rod')];
    const seen = Array.from({ length: 30 }, (_, i) => {
      g.userData.tick(i * 0.25);
      return [wheel.rotation.x, rod.position.y];
    });
    for (let i = 1; i < seen.length; i++) expect(seen[i][0]).toBeGreaterThan(seen[i - 1][0]);
    const ups = seen.map((s) => s[1]);
    expect(Math.max(...ups) - Math.min(...ups)).toBeGreaterThan(1.2);
  });

  it('has a smoking pump at the foot of every wheel', () => {
    const f = new TownForge(
      { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
      { neon: ['#ffb765', 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
    );
    const smoke: { at: THREE.Vector3; wide: number; high: number }[] = [];
    liquidWorks(f, smoke);
    expect(smoke).toHaveLength(WHEELS.length);
  });
});
