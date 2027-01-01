import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TRACKS } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { droneAt, SHOTS } from '@/lib/art/space-race-opening';
import {
  BIKE,
  DECK,
  inStation,
  liftAt,
  PLOT,
  STAGES,
  TALKER,
  TEAM_IDS,
} from '@/lib/art/space-race-stations';
import { placesOf, StationsView, TEAMS } from '.';
import { ALIENS_HERE, MUSHROOMS } from './aliens';
import { FAVOURITES } from './communist';

/** A camera in the front of a team's station. */
const outside = (id: (typeof TEAM_IDS)[number]) => {
  const [x, y, z] = inStation(id, [-14, 4, 0]);
  return new THREE.Vector3(x, y + MARS_GROUND, z);
};
const seen = (o: THREE.Object3D | undefined) => {
  for (let q: THREE.Object3D | null | undefined = o; q; q = q.parent) if (!q.visible) return false;
  return !!o;
};

describe('the stations beside the grid', () => {
  const v = new StationsView(null, true);
  const find = (name: string) => v.group.getObjectByName(name);
  v.group.updateMatrixWorld(true);

  it('are six, each with its own people', () => {
    expect(TEAMS.map((t) => t.id)).toEqual([...TEAM_IDS]);
    for (const id of TEAM_IDS) {
      const all = placesOf(id);
      expect(all.length, id).toBeGreaterThanOrEqual(4);
      expect(all.some((p) => p.at[0] === TALKER.at[0] && p.at[2] === TALKER.at[2])).toBe(true);
      expect(new Set(all.map((p) => p.name)).size).toBe(all.length);
    }
  });

  it('have the machine of a racer of their own, each another', () => {
    const racers = TEAMS.map((t) => t.racer);
    expect(racers).toEqual(['comrade', 'fathom', 'nine', 'velvet', 'hound', 'hask']);
  });

  it('have his six favourite Russians in the communist one', () => {
    expect(Object.keys(FAVOURITES)).toEqual(['1', '3', '4', '8', '10', '11']);
    const names = placesOf('communist').map((p) => p.name);
    for (const n of ['one', 'three', 'four', 'eight', 'ten', 'eleven']) expect(names).toContain(n);
  });

  /** Who of a team has the star. Those who stand there already, and only the few a phone leaves out made
   * anew: making everybody again takes a slow machine over 15 seconds. */
  const stars = (id: 'communist' | 'aliens') =>
    TEAMS.find((t) => t.id === id)?.people.map((p) => {
      const who = find(p.name) ?? p.make(null, false).group;
      let has = false;
      who.traverse((o) => {
        const { map, depthWrite } = ((o as THREE.Mesh).material ??
          {}) as THREE.MeshStandardMaterial;
        if (map && depthWrite === false) has = true;
      });
      return has;
    });

  it('have a red star on every Russian’s back', () => {
    expect(stars('communist')?.every(Boolean)).toBe(true);
  });

  it('have no star on an alien, but something cool before every alien’s eyes', () => {
    expect(stars('aliens')?.some(Boolean)).toBe(false);
    expect(Object.values(ALIENS_HERE).map((c) => c.shades)).not.toContain(undefined);
    // Everybody of two teams is built from nothing, which is slow while coverage is counted.
  }, 60_000);

  it('have no mushroom of the aliens in the wall of the bikers next to them', () => {
    for (const [x, z, high] of MUSHROOMS) expect(z, `${x} ${high}`).toBeLessThanOrEqual(10);
  });

  it('are lived in only where you are: one at a time on a phone, none from far', () => {
    v.update(1, 0.02, outside('miners'));
    expect(seen(find('lamp'))).toBe(true);
    expect(seen(find('professor'))).toBe(false);
    v.update(1, 0.02, outside('communist'));
    expect(seen(find('lamp'))).toBe(false);
    expect(seen(find('professor'))).toBe(true);
    v.update(1, 0.02, outside('communist').setY(900));
    expect(seen(find('professor'))).toBe(false);
  });

  it('are light enough for a phone', () => {
    v.update(1, 0.02, outside('miners'));
    for (const id of TEAM_IDS) {
      v.update(1, 0.02, outside(id));
      let many = 0;
      v.group.traverseVisible((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const g = o.geometry as THREE.BufferGeometry;
        many += (g.index ?? g.attributes.position).count / 3;
      });
      expect(many, id).toBeLessThan(800_000);
    }
  });

  it('let the Professor walk round the bike with his notes, and wait for you when you stop there', () => {
    const at = () => find('professor')?.position.clone() ?? new THREE.Vector3();
    const eye = outside('communist');
    v.update(100, 0.02, eye, { into: 0 });
    const home = at();
    v.update(105, 0.02, eye, { into: 12 });
    expect(at().distanceTo(home)).toBeGreaterThan(2);
    v.update(106, 0.02, eye, { talking: 'communist' });
    expect(at().distanceTo(home)).toBeLessThan(0.01);
  });

  // Asked 2026-12-31: "a purple circle futuristic with black base and purple neons around 3 stairs levels".
  it('have the aliens’ bike and crew on their round stage, nobody with a foot over an edge', () => {
    const wide = STAGES.aliens?.wide ?? [];
    for (const { name, at } of placesOf('aliens'))
      for (const r of wide)
        expect(
          Math.abs(Math.hypot(at[0] - BIKE.at[0], at[2] - BIKE.at[2]) - r),
          name,
        ).toBeGreaterThan(0.5);
    v.update(1, 0.02, outside('aliens'));
    const top = DECK.up + liftAt('aliens', BIKE.at[0], BIKE.at[2]);
    expect(find('frond')?.position.y).toBeCloseTo(top);
    expect(find('pine')?.position.y).toBeCloseTo(top);
    expect(find('quiff')?.position.y).toBeCloseTo(DECK.up);
  });

  it('leave the place of the bike free when your own stands there', () => {
    const bikes = () => {
      let n = 0;
      v.group.traverseVisible((o) => {
        if (o instanceof THREE.Mesh) n++;
      });
      return n;
    };
    v.update(1, 0.02, outside('bikers'));
    const all = bikes();
    v.away = 'bikers';
    v.update(1, 0.02, outside('bikers'));
    expect(bikes()).toBeLessThan(all);
    v.away = null;
  });

  it('goes through every team’s station, names it, and flies through nobody there', () => {
    const track = TRACKS.canyon;
    let from = 0;
    for (const shot of SHOTS.canyon) {
      const id = TEAM_IDS.find((t) => t === shot.id);
      if (id) {
        expect(shot.says).toBe(id);
        const end = droneAt(track, SHOTS.canyon, from + shot.secs - 0.01)?.eye ?? [0, 0, 0];
        // It ends on their floor.
        expect(Math.abs(track.on(end[0], end[2]).off)).toBeGreaterThan(
          PLOT.off - PLOT.deep / 2 - 3,
        );
        for (let t = 0; t < shot.secs; t += 0.1) {
          const eye = droneAt(track, SHOTS.canyon, from + t)?.eye ?? [0, 0, 0];
          for (const { name, at } of placesOf(id)) {
            const [x, , z] = inStation(id, at);
            expect(Math.hypot(x - eye[0], z - eye[2]), `${name} ${t}`).toBeGreaterThan(1.2);
          }
        }
      }
      from += shot.secs;
    }
  });
});
