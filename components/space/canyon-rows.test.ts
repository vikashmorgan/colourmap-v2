import * as THREE from 'three';
import { expect, it } from 'vitest';
import { CANYON_TRACK } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { onCanyon } from '@/lib/art/space-canyon-land';
import { ROW_LIGHTS } from '@/lib/art/space-canyon-rows';
import { newRally, yourRacer } from '@/lib/art/space-rally';
import { rowsView } from './canyon-rows';

it('runs its light ahead of you in the race, and only burns low without one', () => {
  const v = rowsView();
  expect(v.group.position.y).toBe(MARS_GROUND);
  let glow: THREE.Mesh | undefined;
  let tris = 0;
  v.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.userData.lights) glow = o;
    else tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  expect(glow?.userData.lights).toBe(ROW_LIGHTS.length);
  expect(tris).toBeGreaterThan(1000);
  expect(tris).toBeLessThan(60_000);
  const { uniforms } = glow?.material as THREE.ShaderMaterial;
  v.update(null);
  expect(uniforms.uSpeed.value).toBe(0);
  const r = newRally(CANYON_TRACK);
  r.phase = 'race';
  const you = yourRacer(r);
  you.speed = 120;
  v.update(r);
  expect(uniforms.uSpeed.value).toBe(120);
  expect(uniforms.uS.value).toBeCloseTo(onCanyon(you.pos[0], you.pos[2]).s);
});
