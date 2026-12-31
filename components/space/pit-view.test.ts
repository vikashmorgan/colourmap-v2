import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CANYON_TRACK } from '@/lib/art/race-track';
import { galeAt } from '@/lib/art/space-canyon-sights';
import { pitSpot } from '@/lib/art/space-race-pit';
import { TEAM_IDS } from '@/lib/art/space-race-stations';
import { newRally, yourRacer } from '@/lib/art/space-rally';
import { BESIDE, type PitLook, PitView, SEE } from './pit-view';

const SCREENS = [
  [1280, 720],
  [390, 844],
  [844, 390],
] as const;

describe('you at the station', () => {
  const rally = newRally(CANYON_TRACK);
  const make = (team: (typeof TEAM_IDS)[number], calm = false) => {
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 5000);
    return { camera, pit: new PitView(camera, pitSpot(team), rally, calm) };
  };
  const wait = (pit: PitView, secs: number, [w, h]: readonly [number, number]) => {
    for (let t = 0; t < secs; t += 1 / 30) pit.update(1 / 30, w, h);
  };

  it('stands you on your place, still, and leaves the race as it was', () => {
    const { pit } = make('miners');
    const was = [...yourRacer(rally).pos];
    expect(pit.race.racers).toHaveLength(1);
    const you = yourRacer(pit.race);
    expect(you.pos[0]).toBe(pit.spot.bike.at[0]);
    expect(you).toMatchObject({ speed: 0, roll: 0, yaw: pit.spot.bike.yaw, flame: false });
    // Far enough in for the crowd to stand back, and no storm of the last lap.
    expect(galeAt(you.way, CANYON_TRACK.length, CANYON_TRACK.laps)).toBe(0);
    expect(you.way).toBeGreaterThan(40);
    expect(yourRacer(rally).pos).toEqual(was);
    expect(rally.racers.length).toBeGreaterThan(1);
  });

  it.each(SCREENS)('has the face of whoever speaks in a picture %i by %i', (w, h) => {
    for (const team of TEAM_IDS) {
      const { pit } = make(team);
      for (const look of ['talk', 'choose'] as PitLook[]) {
        pit.look = look;
        wait(pit, SEE + 3, [w, h]);
        const m = pit.mouth(w, h);
        if (!m) throw new Error(`${team} ${look}: behind the camera`);
        expect(m.x).toBeGreaterThan(w * 0.1);
        expect(m.x).toBeLessThan(w * 0.9);
        expect(m.y).toBeGreaterThan(h * 0.05);
        expect(m.y).toBeLessThan(h * 0.75);
      }
    }
  });

  it('sees the front of whoever speaks, not the back', () => {
    for (const team of TEAM_IDS) {
      const { pit, camera } = make(team);
      wait(pit, SEE + 2, [1280, 720]);
      const { at, yaw } = pit.spot.speaker;
      const to = Math.atan2(camera.position.x - at[0], camera.position.z - at[2]);
      expect(Math.cos(to - yaw)).toBeGreaterThan(0.2);
    }
  });

  it.each(
    SCREENS,
  )('has your bike above the levers, or beside them, in a picture %i by %i', (w, h) => {
    for (const team of TEAM_IDS) {
      const { pit, camera } = make(team);
      pit.look = 'levers';
      wait(pit, 2, [w, h]);
      const [x, y, z] = pit.spot.bike.at;
      const p = new THREE.Vector3(x, y + 1.2, z).project(camera);
      if (w / h >= BESIDE) {
        expect(p.x).toBeGreaterThan(-0.75);
        expect(p.x).toBeLessThan(-0.3);
      } else {
        expect(Math.abs(p.x)).toBeLessThan(0.6);
        expect(p.y).toBeGreaterThan(-0.05);
      }
      // All of you is in the picture.
      const head = new THREE.Vector3(x, y + 2.9, z).project(camera);
      expect(head.y).toBeLessThan(0.95);
    }
  });

  it('cuts instead of travelling where motion is unwelcome', () => {
    const { pit, camera } = make('mafia', true);
    pit.look = 'levers';
    pit.update(1 / 30, 1280, 720);
    const at = camera.position.clone();
    wait(pit, 1, [1280, 720]);
    expect(camera.position.distanceTo(at)).toBeLessThan(1);
  });

  it('gives the camera back whole', () => {
    const { pit, camera } = make('mafia');
    wait(pit, 3, [1280, 720]);
    pit.leave();
    expect(camera.view?.enabled ?? false).toBe(false);
  });
});
