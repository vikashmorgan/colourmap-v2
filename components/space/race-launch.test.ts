import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TRACKS } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { newRally } from '@/lib/art/space-rally';
import { launchView } from './race-launch';

const track = TRACKS.rally;
const fire = (v: ReturnType<typeof launchView>) => {
  const mesh = v.group.getObjectByName('racers fire') as THREE.Mesh;
  return { mesh, u: (mesh.material as THREE.ShaderMaterial).uniforms };
};

describe('the fire of the racers', () => {
  it('goes off on each number and at the go, once each', () => {
    const v = launchView(track, true);
    const rally = newRally(track);
    const heard: (string | null)[] = [];
    const step = (t: number) => {
      v.update(rally, t, []);
      if (v.heard) heard.push(v.heard);
    };
    // The drone films: the clock stands still, and nothing goes off.
    step(0);
    step(1);
    expect(heard).toEqual([]);
    for (let i = 0; i < 40; i++) {
      rally.count = Math.max(0.001, rally.count - 0.08);
      step(1 + 0.08 * i);
    }
    expect(heard).toEqual(['count', 'count', 'count']);
    rally.phase = 'race';
    rally.time = 0.1;
    step(5);
    step(5.1);
    expect(heard).toEqual(['count', 'count', 'count', 'go']);
    v.update(null, 6, []);
    expect(fire(v).mesh.visible).toBe(false);
  });

  it('explodes where each one stood, though they are gone', () => {
    const v = launchView(track, true);
    const rally = newRally(track);
    v.update(rally, 0, []);
    const [x, , z] = rally.racers[0].pos;
    rally.phase = 'race';
    rally.time = 0.5;
    rally.racers[0].pos = [x + 400, 0, z];
    v.update(rally, 1, []);
    const { u } = fire(v);
    expect(u.uSince.value).toBe(0.5);
    expect(Math.hypot(u.uFrom.value[0].x - x, u.uFrom.value[0].z - z)).toBeLessThan(3);
    expect(u.uFrom.value[0].y).toBeGreaterThan(MARS_GROUND - 40);
  });

  it('blows out of the back of whatever burns, and of nothing that has fire of its own', () => {
    const v = launchView(track, true);
    const rally = newRally(track);
    const group = new THREE.Group();
    group.position.set(10, 5, 20);
    group.rotation.set(0, Math.PI / 2, 0, 'YXZ');
    const plume = { group, at: new THREE.Vector3(0, 1, -2), spread: 0.3, size: 1 };
    v.update(rally, 0, [
      { plume, heat: 0.8 },
      { plume: null, heat: 1 },
    ]);
    const { u } = fire(v);
    // It looks along +x, so the fire leaves it at -x.
    expect(u.uAt.value[0].x).toBeCloseTo(8);
    expect(u.uBack.value[0].x).toBeCloseTo(-1);
    expect(u.uHow.value[0].x).toBe(0.8);
    expect([u.uHow.value[0].y, u.uHow.value[1].y]).toEqual([1, 0]);
  });
});
