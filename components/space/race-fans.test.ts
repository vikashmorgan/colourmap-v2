import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { TRACKS } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { fansAt, GROUNDS, PARADE } from '@/lib/art/space-race-fans';
import { newRally, type Rally, yourRacer } from '@/lib/art/space-rally';
import { fansView, SEEN } from './race-fans';

vi.mock('@/components/canyon/folk-pack', async (real) => ({
  ...(await real<typeof import('@/components/canyon/folk-pack')>()),
  loadFolk: () => new Promise(() => {}),
}));

const track = TRACKS.canyon;
const camera = new THREE.PerspectiveCamera();
const lookFrom = (far: number, on = track) => {
  const g = on.gates[0];
  camera.position.set(g.x, MARS_GROUND + on.floor(g.x, g.z) + 4 + far, g.z);
  camera.updateMatrixWorld();
};
type View = ReturnType<typeof fansView>;
const step = (v: View, rally: Rally | null, secs: number, over = {}) => {
  for (let i = 0; i < secs * 30; i++)
    v.update({ rally, film: false, clear: false, t: i / 30, dt: 1 / 30, camera, ...over });
};
/** How far each shadow, so each of them, stands from the middle of the way. */
const offs = (v: View, on = track) => {
  const dark = v.group.getObjectByName('shadows') as THREE.InstancedMesh;
  const m = new THREE.Matrix4();
  return Array.from({ length: dark.count }, (_, i) => {
    dark.getMatrixAt(i, m);
    return Math.abs(on.on(m.elements[12], m.elements[14]).off);
  });
};
const fans = fansAt('canyon').length;

describe('the crowd at the start', () => {
  it('has red smoke, somebody under every shadow, and flags only before the riders of the Rally', () => {
    const v = fansView(track);
    expect(v.group.getObjectByName('red smoke')).toBeDefined();
    const flags = (w: View) => w.group.getObjectByName('fan flags')?.userData.fanFlags ?? 0;
    expect(flags(v)).toBe(0);
    expect(flags(fansView(TRACKS.rally))).toBe(PARADE.many);
    lookFrom(0);
    step(v, null, 0.1);
    expect(offs(v)).toHaveLength(fans);
  });

  it('is loud beside you, silent and gone far away', () => {
    const v = fansView(track);
    lookFrom(0);
    step(v, newRally(track), 0.1);
    expect(v.loud).toBeGreaterThan(0.8);
    lookFrom(SEEN + 100);
    step(v, null, 0.1);
    expect(v.loud).toBe(0);
    expect(v.group.visible).toBe(false);
  });

  it('has bearers in front of the riders who clear the way for the count', () => {
    // In the Mars Rally: in the canyon the soldiers march there (race-army.ts).
    const rallyTrack = TRACKS.rally;
    const v = fansView(rallyTrack);
    const rally = newRally(rallyTrack);
    lookFrom(0, rallyTrack);
    step(v, rally, 1, { film: true });
    const bearers = () => offs(v, rallyTrack).slice(fansAt('rally').length);
    expect(Math.min(...bearers())).toBeLessThan(18);
    step(v, rally, 4, { clear: true });
    expect(Math.min(...bearers())).toBeGreaterThan(28);
  });

  it('goes back to the edges once you are gone, and is close again for the next race', () => {
    const v = fansView(track);
    const rally = newRally(track);
    lookFrom(0);
    step(v, rally, 0.2);
    const close = offs(v)[0];
    expect(close).toBeLessThan(GROUNDS.canyon.close + 8);
    rally.phase = 'race';
    rally.time = 12;
    yourRacer(rally).way = 900;
    for (const r of rally.racers) r.pos = [r.pos[0] + 5000, r.pos[1], r.pos[2]];
    step(v, rally, 15);
    expect(Math.min(...offs(v))).toBeGreaterThan(GROUNDS.canyon.back - 4);
    step(v, newRally(track), 0.1);
    expect(offs(v)[0]).toBeCloseTo(close, 0);
  });

  it('jumps out of the way of a racer who comes too near', () => {
    const v = fansView(track);
    const rally = newRally(track);
    lookFrom(0);
    step(v, rally, 0.1);
    const dark = v.group.getObjectByName('shadows') as THREE.InstancedMesh;
    const m = new THREE.Matrix4();
    dark.getMatrixAt(20, m);
    const [x, z] = [m.elements[12], m.elements[14]];
    const was = offs(v)[20];
    rally.phase = 'race';
    rally.time = 1;
    rally.racers[0].pos = [x, 0, z];
    step(v, rally, 0.5);
    expect(offs(v)[20]).toBeGreaterThan(was + 3);
  });
});
