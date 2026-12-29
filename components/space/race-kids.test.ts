import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TRACKS } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { newRally, type Rally } from '@/lib/art/space-rally';
import { kidsView } from './race-kids';

const track = TRACKS.canyon;
const place = (along: number, left: number) => {
  const c = track.at(track.gates[0].s + along);
  const [x, z] = [c.x + Math.cos(c.yaw) * left, c.z - Math.sin(c.yaw) * left];
  return { at: [x, track.floor(x, z), z] as [number, number, number], yaw: c.yaw };
};
const [x, , z] = place(-60, 0).at;
const eye = new THREE.Vector3(x, MARS_GROUND + 5, z);
type View = ReturnType<typeof kidsView>;
const step = (v: View, rally: Rally | null, secs: number, over = {}) => {
  for (let i = 0; i < secs * 60; i++)
    v.update({ rally, film: false, clear: false, back: false, dt: 1 / 60, eye, ...over });
};
const offs = (v: View) => v.at.map(([a, , b]) => Math.abs(track.on(a, b).off));

describe('the little flag robots, drawn', () => {
  it('run in for the count and are off to the sides at the go', () => {
    const v = kidsView(track, place, true);
    const rally = newRally(track);
    step(v, rally, 1, { film: true });
    expect(Math.min(...offs(v))).toBeGreaterThan(20);
    step(v, rally, 1.6, { film: true, clear: true });
    expect(Math.max(...offs(v))).toBeLessThan(13);
    rally.count = 0.8;
    step(v, rally, 1.4);
    expect(Math.min(...offs(v))).toBeGreaterThan(24);
  });

  it('are one drawing each, with one more for all the flags, and none from far away', () => {
    const v = kidsView(track, place, true);
    let meshes = 0;
    v.group.traverse((o) => {
      if (o instanceof THREE.Mesh) meshes++;
    });
    expect(meshes).toBe(5);
    step(v, null, 0.1, { eye: new THREE.Vector3(x + 3000, 0, z) });
    expect(v.group.visible).toBe(false);
  });

  it('jump out of the way of a racer', () => {
    const v = kidsView(track, place, true);
    const rally = newRally(track);
    step(v, rally, 2);
    rally.phase = 'race';
    step(v, rally, 0.02);
    const was = offs(v)[0];
    const calm = kidsView(track, place, true);
    step(calm, rally, 0.02);
    rally.racers[0].pos = [v.at[0][0], 0, v.at[0][2]];
    step(v, rally, 0.2);
    expect(offs(v)[0]).toBeGreaterThan(was + 5);
  });
});
