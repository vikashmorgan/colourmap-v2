import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ARMY_FILE } from '@/components/canyon/army-pack';
import { readFolk } from '@/components/canyon/folk-pack';
import { TRACKS } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { ASIDE, EDGE } from '@/lib/art/space-race-drill';
import { GROUNDS } from '@/lib/art/space-race-fans';
import { lengthOf, shotsFor } from '@/lib/art/space-race-opening';
import { newRally, type Rally, yourRacer } from '@/lib/art/space-rally';
import { type ArmyView, armyView, SEEN } from './race-army';

vi.mock('@/components/canyon/folk-pack', async (real) => ({
  ...(await real<typeof import('@/components/canyon/folk-pack')>()),
  loadFolk: () => new Promise(() => {}),
}));
const raw = readFileSync(`public${ARMY_FILE}`);
const looks = readFolk(
  raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer,
);

const track = TRACKS.canyon;
const g = track.gates[0];
const shots = shotsFor('canyon', false);
const camera = new THREE.PerspectiveCamera();
const lookFrom = (far: number) => {
  camera.position.set(g.x, MARS_GROUND + track.floor(g.x, g.z) + 4 + far, g.z);
  camera.updateMatrixWorld();
};
const film = (v: ArmyView, rally: Rally, from: number, to: number) => {
  let stamps = 0;
  for (let t = from; t < to; t += 1 / 30) {
    v.update({ rally, film: { shots, t }, dt: 1 / 30, camera });
    if (v.stamp > 0) stamps++;
  }
  return stamps;
};
const later = (v: ArmyView, rally: Rally | null, secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) v.update({ rally, film: null, dt: 1 / 30, camera });
};
const offs = (v: ArmyView) => v.at.map((p) => Math.abs(track.on(p.x, p.z).off));

describe('the soldiers at the start of the canyon race', () => {
  it('march in the middle, before the riders, a stamp with every step', () => {
    const v = armyView(track);
    const rally = newRally(track);
    lookFrom(0);
    expect(film(v, rally, 30, 33)).toBe(6);
    expect(Math.max(...offs(v))).toBeLessThan(8);
    for (const p of v.at)
      for (const r of rally.racers)
        expect(Math.hypot(p.x - r.pos[0], p.z - r.pos[2])).toBeGreaterThan(10);
  });

  it('are off the way by the go, whether you saw the film or not', () => {
    lookFrom(0);
    for (const seen of [0.5, 9, 15, 34, lengthOf(shots)]) {
      const v = armyView(track);
      const rally = newRally(track);
      film(v, rally, 0, seen);
      later(v, rally, 3);
      expect(Math.min(...offs(v)), `${seen}`).toBeGreaterThan(EDGE - 1.5);
      // And out of every lane as the riders come.
      rally.phase = 'race';
      rally.time = 1;
      for (const r of rally.racers) r.way += 60;
      later(v, rally, 0.1);
      expect(Math.min(...offs(v)), `${seen}`).toBeGreaterThan(ASIDE - 1.5);
    }
  });

  it('go back to the edges once you are gone, and march again in the next race', () => {
    const v = armyView(track);
    const rally = newRally(track);
    lookFrom(0);
    film(v, rally, 0, lengthOf(shots));
    later(v, rally, 3);
    rally.phase = 'race';
    rally.time = 12;
    yourRacer(rally).way = 900;
    for (const r of rally.racers) r.pos = [r.pos[0] + 5000, r.pos[1], r.pos[2]];
    later(v, rally, 30);
    expect(Math.min(...offs(v))).toBeGreaterThan(GROUNDS.canyon.back - 10);
    film(v, newRally(track), 11, 12);
    expect(Math.max(...offs(v))).toBeLessThan(8);
  });

  it('step aside for a racer who comes too near', () => {
    const v = armyView(track);
    const rally = newRally(track);
    lookFrom(0);
    film(v, rally, 0, lengthOf(shots));
    later(v, rally, 3);
    const was = offs(v)[1];
    rally.phase = 'race';
    rally.time = 1;
    rally.racers[0].pos = v.at[1].toArray();
    later(v, rally, 0.4);
    expect(offs(v)[1]).toBeGreaterThan(was + 3);
  });

  it('stand by the way when nobody races, and are gone from far away', () => {
    const v = armyView(track, true);
    lookFrom(0);
    later(v, null, 0.1);
    expect(Math.min(...offs(v))).toBeGreaterThan(EDGE - 1.5);
    expect(v.stamp).toBe(0);
    lookFrom(SEEN.far + 100);
    later(v, null, 0.1);
    expect(v.group.visible).toBe(false);
  });

  it('are drawn in full from near and lightly from afar, a shadow with each', () => {
    const v = armyView(track);
    v.dress(looks);
    const shown = () => v.group.children.filter((o) => o.visible).map((o) => o.name);
    lookFrom(0);
    later(v, null, 0.1);
    expect(shown()).toContain('officer near');
    expect(shown()).toContain('officer near shadow');
    expect(shown()).toContain('general near');
    expect(shown()).toHaveLength(12);
    lookFrom(300);
    later(v, null, 0.1);
    expect(shown().every((n) => n.includes('far'))).toBe(true);
  });
});
