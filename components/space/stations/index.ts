/**
 * The racing teams' stations beside the grid of the Canyon Race (docs/specs/drive-race-stations.md): six
 * houses, each in its own colours, and in the nearest of them its people at work round their bike.
 */

import * as THREE from 'three';
import { Kit, skin } from '@/components/lake/kit';
import { type BikeView, PARKED } from '@/components/ride/bike-kit';
import { buildMount } from '@/components/riders/machines';
import { racerOf, rideOf } from '@/lib/art/racers';
import { MARS_GROUND } from '@/lib/art/space';
import { SHOTS } from '@/lib/art/space-race-opening';
import {
  BIG,
  BIKE,
  BIKE_BIG,
  groundOf,
  liftAt,
  roundAt,
  type Spot,
  STATIONS,
  stationOf,
  TALKER,
  type TeamId,
} from '@/lib/art/space-race-stations';
import { CampForge, settleCamp } from '../canyon-camp';
import { type Forge, halos } from '../copper';
import { AIR, inAir } from '../mars-air';
import { later } from '../slices';
import { aliens } from './aliens';
import { bikers } from './bikers';
import { communist } from './communist';
import { mafia } from './mafia';
import { miners } from './miners';
import type { Living, Person } from './people';
import { pirates } from './pirates';
import { type StationLook, UP } from './plot';

export const TEAMS: readonly StationLook[] = [communist, miners, mafia, aliens, bikers, pirates];

/** From how near a station is lived in (m), and how many at once. */
export const SEEN = { far: 95, desk: 2, phone: 1 };
/** Seconds into the film before the race at which it comes to the Professor. */
const ENTERS = SHOTS.canyon
  .slice(
    0,
    SHOTS.canyon.findIndex((s) => s.id === 'communist'),
  )
  .reduce((n, s) => n + s.secs, 0);
/** They stand in low light: what shines on them is doubled, as on all who live here. */
const BRIGHT = 2;

/** The air of Mars on everything that brings its own skin, once. */
function aired(o: THREE.Object3D, bright = BRIGHT) {
  o.traverse((q) => {
    if (!(q instanceof THREE.Mesh)) return;
    for (const m of [q.material].flat() as THREE.Material[])
      if (m instanceof THREE.MeshStandardMaterial && !m.transparent && !m.userData.air) {
        inAir(m, { ownSand: true });
        m.envMapIntensity *= bright;
      }
  });
}

interface Home {
  look: StationLook;
  group: THREE.Group;
  /** Only drawn when you are near: its people, its bike, the fine things. */
  inside: THREE.Group;
  bike: BikeView | null;
  folk: { who: Person; it: Living; place: THREE.Group }[];
}

export class StationsView {
  readonly group = new THREE.Group();
  /** The team whose own bike is standing there instead (the stop after the first lap). */
  away: TeamId | null = null;
  private homes: Home[] = [];
  /** When the Professor last stood where he talks to you: his round is counted from there. */
  private from = 0;
  private to = new THREE.Vector3();

  constructor(
    private env: THREE.Texture | null,
    private phone: boolean,
    folk = true,
  ) {
    this.group.position.y = MARS_GROUND;
    this.group.userData.stations = true;
    const spills: Forge['spills'] = [];
    for (const look of TEAMS) {
      const { at, yaw } = groundOf(stationOf(look.id));
      later(() => {
        const f = new CampForge(look.tones, look.lights);
        f.at(...at, yaw, () => look.build(f));
        spills.push(...settleCamp(this.group, f, `station-${look.id}`));
        for (const o of f.alive) this.group.add(o);
      });
      const group = new THREE.Group();
      group.position.set(...at);
      group.rotation.y = yaw;
      const inside = new THREE.Group();
      inside.visible = false;
      group.add(inside);
      this.group.add(group);
      const home: Home = { look, group, inside, bike: null, folk: [] };
      this.homes.push(home);
      later(() => this.furnish(home));
      if (folk) this.fill(home);
    }
    later(() => this.group.add(halos(spills, AIR.uAirT)));
  }

  /** Its people and their bikes; they take the longest to make. */
  makeFolk = () => {
    for (const home of this.homes) this.fill(home);
  };

  private furnish({ look, inside }: Home) {
    const fine = !this.phone;
    const floor = new THREE.Group();
    floor.position.y = UP;
    if (look.things) {
      const k = new Kit(fine);
      look.things(k);
      floor.add(new THREE.Mesh(k.done(), skin(this.env, fine)));
    }
    for (const o of look.extras?.(this.env, fine) ?? []) floor.add(o);
    aired(floor);
    inside.add(floor);
  }

  private fill(home: Home) {
    const { look, inside } = home;
    const { env, phone } = this;
    later(() => {
      const v = buildMount(
        look.racer,
        rideOf(look.racer),
        env,
        !phone,
        racerOf(look.racer).own?.coat,
      );
      v.group.scale.multiplyScalar(BIKE_BIG);
      v.group.rotation.y = BIKE.yaw;
      aired(v.group);
      home.bike = v;
      inside.add(v.group);
    });
    for (const who of look.people)
      if (!(phone && who.spare))
        later(() => {
          // Whoever talks to you is seen from near; the others stand farther off.
          const it = who.make(env, !phone && who.at === TALKER.at);
          const place = new THREE.Group();
          place.name = who.name;
          const [x, y, z] = who.at;
          place.position.set(x, y + liftAt(look.id, x, z), z);
          place.rotation.y = who.yaw;
          place.scale.setScalar(BIG * (who.big ?? 1));
          place.add(it.group);
          aired(place);
          inside.add(place);
          home.folk.push({ who, it, place });
        });
  }

  /** `talking`: a team's own talker keeps his eyes on you. `into`: seconds into the film before the race. */
  update(
    t: number,
    dt: number,
    camera: THREE.Vector3,
    { talking = null, into = null }: { talking?: TeamId | null; into?: number | null } = {},
  ) {
    // In the film he sets off as the drone comes in; and he waits for you when you stop there.
    if ((into !== null && into < ENTERS) || talking || this.away) this.from = t;
    const near = this.homes
      .map((h) => ({ h, d: h.group.getWorldPosition(this.to).distanceTo(camera) }))
      .sort((a, b) => a.d - b.d);
    const most = this.phone ? SEEN.phone : SEEN.desk;
    near.forEach(({ h, d }, i) => {
      h.inside.visible = i < most && d < SEEN.far;
      if (!h.inside.visible) return;
      const { bike } = h;
      if (bike) {
        bike.group.visible = this.away !== h.look.id;
        bike.update({ ...PARKED, t });
        const [x, y, z] = BIKE.at;
        const up = y + liftAt(h.look.id, x, z);
        bike.group.position.set(x, up + 0.34 + 0.05 * Math.sin(t * 1.3), z);
      }
      const eye = h.group.worldToLocal(this.to.copy(camera));
      for (const { who, it, place } of h.folk) {
        const walk = who.walks ? roundAt(t - this.from) : null;
        if (walk) {
          place.position.set(walk.at[0], who.at[1], walk.at[1]);
          place.rotation.y = walk.yaw;
        }
        const to = Math.atan2(eye.x - who.at[0], eye.z - who.at[2]) - who.yaw;
        const turn = Math.atan2(Math.sin(to), Math.cos(to));
        const looks = who.curious || (talking === h.look.id && who.at === TALKER.at);
        it.update(t, looks && Math.abs(turn) < 1.5 ? turn : null, dt, walk);
      }
    });
  }
}

/** Where each of a team stands, for whoever moves a camera. */
export const placesOf = (id: TeamId): { name: string; at: Spot }[] =>
  (TEAMS.find((s) => s.id === id)?.people ?? []).map(({ name, at: [x, y, z] }) => ({
    name,
    at: [x, y + liftAt(id, x, z), z],
  }));
export { STATIONS };
