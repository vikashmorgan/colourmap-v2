import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { TRACKS } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { CROWD, fansAt, GROUNDS } from '@/lib/art/space-race-fans';
import { kidsAt } from '@/lib/art/space-race-kids';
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
  it('has red smoke, somebody under every shadow, and flags only with the little robots', () => {
    const v = fansView(track);
    expect(v.group.getObjectByName('red smoke')).toBeDefined();
    const flags = (w: View) => w.group.getObjectByName('fan flags')?.userData.fanFlags ?? 0;
    for (const w of [v, fansView(TRACKS.rally)]) expect(flags(w)).toBe(kidsAt().length);
    lookFrom(0);
    step(v, null, 0.1);
    expect(offs(v)).toHaveLength(fans + kidsAt().length);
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

  it('has little robots march before the riders of the Rally, who clear the way for the go', () => {
    const rallyTrack = TRACKS.rally;
    const v = fansView(rallyTrack);
    const rally = newRally(rallyTrack);
    lookFrom(0, rallyTrack);
    step(v, rally, 1, { film: true });
    const kids = () => offs(v, rallyTrack).slice(fansAt('rally').length);
    expect(Math.min(...kids())).toBeLessThan(18);
    rally.count = 0.8;
    step(v, rally, 3);
    expect(Math.min(...kids())).toBeGreaterThan(28);
  });

  it('is close again for the winners, without the little robots', () => {
    const v = fansView(track);
    lookFrom(0);
    step(v, newRally(track), 0.2, { film: true, party: true });
    expect(v.group.getObjectByName('flag robots')?.visible).toBe(false);
    const dark = v.group.getObjectByName('shadows') as THREE.InstancedMesh;
    const m = new THREE.Matrix4();
    dark.getMatrixAt(dark.count - 1, m);
    expect(m.elements[13]).toBeLessThan(-1000);
    expect(v.loud).toBeGreaterThan(0.7);
    step(v, newRally(track), 0.2, { film: true });
    expect(v.group.getObjectByName('flag robots')?.visible).toBe(true);
  });

  it('goes back to the edges once you are gone, and is close again for the next race', () => {
    const v = fansView(track);
    const rally = newRally(track);
    lookFrom(0);
    step(v, rally, 0.2);
    const close = offs(v)[0];
    expect(close).toBeLessThan(GROUNDS.canyon.press + 3);
    rally.phase = 'race';
    rally.time = 12;
    yourRacer(rally).way = 900;
    for (const r of rally.racers) r.pos = [r.pos[0] + 5000, r.pos[1], r.pos[2]];
    step(v, rally, 15);
    expect(Math.min(...offs(v))).toBeGreaterThan(GROUNDS.canyon.back - 6);
    step(v, newRally(track), 0.1);
    expect(offs(v)[0]).toBeCloseTo(close, 0);
  });

  it('opens before the riders at the go, wide enough for every lane', () => {
    const v = fansView(track);
    const rally = newRally(track);
    lookFrom(0);
    step(v, rally, 0.1);
    const before = offs(v).slice(0, fans);
    expect(Math.min(...before)).toBeLessThan(GROUNDS.canyon.press + 1);
    // The second go, after a stop on the way, finds them at the edges (docs/specs/drive-race-pit.md).
    rally.phase = 'race';
    rally.time = 1.5;
    for (const r of rally.racers) r.way += 80;
    step(v, rally, 0.2);
    const near = fansAt('canyon').map((f) => f.close[0] < 40);
    const now = offs(v).slice(0, fans);
    expect(now).toHaveLength(before.length);
    for (const [i, off] of now.entries())
      if (near[i]) expect(off).toBeGreaterThan(GROUNDS.canyon.open - 1.5);
    expect(Math.max(...now)).toBeLessThan(GROUNDS.canyon.open + CROWD.rows * CROWD.deep + 6);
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
    const was = Math.max(offs(v)[20], GROUNDS.canyon.open - 1.5);
    rally.phase = 'race';
    rally.time = 1;
    rally.racers[0].pos = [x, 0, z];
    step(v, rally, 0.5);
    // It stands on the spot he has just jumped to.
    expect(offs(v)[20]).toBeGreaterThan(was + 1);
  });
});
