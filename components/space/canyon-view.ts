/**
 * The Canyon Race in the space scene (docs/specs/drive-canyon-race.md): the whole canyon behind the
 * capsule wall, always there over Mars, the three riders waiting on the grid, and while you race,
 * what the four of you throw up. The rules are lib/art/space-rally.ts on `CANYON_TRACK`.
 */

import * as THREE from 'three';
import { loadFolk } from '@/components/canyon/folk-pack';
import { RoadBand } from '@/components/small-robots/roadside';
import { CANYON_TRACK, type RivalId } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { BLACK, blackAt } from '@/lib/art/space-canyon-dark';
import {
  canyonHalf,
  hallAt,
  inCave,
  inPassage,
  onCanyon,
  SCREE,
  wallHigh,
} from '@/lib/art/space-canyon-land';
import { CANYON_PLAY, galeAt } from '@/lib/art/space-canyon-sights';
import { type Racer, type Rally, yourRacer } from '@/lib/art/space-rally';
import type { FireSound } from '@/lib/art/space-rally-fire';
import { type CableView, cableView } from './canyon-cable';
import { capsulesView } from './canyon-capsules';
import { type CartsView, cartsView } from './canyon-carts';
import { CanyonCast } from './canyon-cast';
import { communeView } from './canyon-commune';
import { type CrowdView, crowdView, TALL, watchers } from './canyon-crowd';
import { type DeepView, deepView } from './canyon-deep';
import { type DustView, dustView } from './canyon-dust';
import { exitView } from './canyon-exit';
import { framesView } from './canyon-frames';
import { furnacesView } from './canyon-furnaces';
import { type GaleView, galeView } from './canyon-gale';
import { glassView } from './canyon-glass';
import { caveGlow } from './canyon-glow';
import { hulksView } from './canyon-hulks';
import { type LampsView, lampsView } from './canyon-lamps';
import { canyonRock, MIRROR } from './canyon-land';
import { lettersView } from './canyon-letters';
import { linesView } from './canyon-lines';
import { type MineView, mineView } from './canyon-mine';
import { type MinersView, minersView } from './canyon-miners';
import { passageView } from './canyon-passage';
import { type PipesView, pipesView } from './canyon-pipes';
import { onBike, RIDER_IDS } from './canyon-riders';
import { rowsView } from './canyon-rows';
import { shipView } from './canyon-ship';
import { type SightsView, sightsView } from './canyon-sights';
import { startView } from './canyon-start';
import { townView } from './canyon-town';
import { type VeinsView, veinsView } from './canyon-veins';
import { type Walkers, walkers } from './canyon-walkers';
import { wreckView } from './canyon-wreck';
import { AIR, inAir } from './mars-air';
import { type ArmyView, armyView } from './race-army';
import { type FansView, fansView } from './race-fans';
import { DUST, type Own, RacePack } from './race-pack';
import { later } from './slices';
import { StationsView } from './stations';

const smooth = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** How much a place is down in the canyon (1) rather than out over the desert (0), and how deep it is
 * in the cave (m, negative outside). */
export function downIn(p: THREE.Vector3): { canyon: number; cave: number } {
  const { s, off } = onCanyon(p.x, p.z);
  const high = p.y - MARS_GROUND;
  // From one wall to the other across the floor: on the last straight one side is open to the desert,
  // and the dust must not come and go as you cross the middle.
  const half = canyonHalf(s);
  const [left, right] = [wallHigh(s, 1), wallHigh(s, -1)];
  const wall = right + (left - right) * smooth(-half * 0.5, half + SCREE, off);
  const side = smooth(half + SCREE + 90, half + SCREE, Math.abs(off));
  return { canyon: side * smooth(wall * 1.9, wall * 0.9, high), cave: inCave(s) };
}

export class CanyonView {
  readonly group = new THREE.Group();
  /** 0..1: how deep in the cave the camera is, for the scene's own lights. */
  dark = 0;
  /** How far along the loop you are when you are down in it, for what you hear; else null. */
  along: number | null = null;
  /** What you hear of the fires that go off for you. */
  blast: FireSound | null = null;
  private mine: MineView | null = null;
  private deep: DeepView | null = null;
  private lamps: LampsView | null = null;
  private veins: VeinsView | null = null;
  private miners: MinersView | null = null;
  private carts: CartsView | null = null;
  private pack: RacePack | null = null;
  private dust: DustView | null = null;
  private gale: GaleView | null = null;
  private sights: SightsView | null = null;
  private walkers: Walkers | null = null;
  private crowd: CrowdView | null = null;
  private pipes: PipesView | null = null;
  private rows: ReturnType<typeof rowsView> | null = null;
  private cable: CableView | null = null;
  private cast: CanyonCast | null = null;
  /** The little robots who play on the way. */
  band: RoadBand | null = null;
  private you = new THREE.Vector3();
  private mirrors: THREE.Object3D[] = [];
  /** Who came to the start (race-fans.ts); the scene moves them. */
  fans: FansView | null = null;
  /** The soldiers who march before the race (race-army.ts); the scene moves them too. */
  army: ArmyView | null = null;
  /** The racing teams' stations beside the grid. */
  stations: StationsView | null = null;
  private riders = new Map<RivalId, ReturnType<typeof onBike>>();

  /** `folk`: with its racers and the robots by the track; without them, `makeFolk` brings them later.
   * `rock`: with its walls; without them, `canyonRock` brings them, for whoever sees only those. */
  constructor(
    private env: THREE.Texture | null = null,
    private phone = false,
    folk = true,
    rock = true,
  ) {
    this.group.userData.canyon = true;
    const lot = (build: () => THREE.Object3D) =>
      later(() => {
        this.group.add(build());
      });
    if (rock) lot(() => canyonRock(phone));
    lot(() => caveGlow(phone));
    lot(() => {
      this.mine = mineView();
      return this.mine.group;
    });
    lot(() => {
      this.deep = deepView();
      return this.deep.group;
    });
    lot(framesView);
    lot(() => {
      this.lamps = lampsView();
      return this.lamps.group;
    });
    lot(() => {
      this.veins = veinsView();
      return this.veins.mesh;
    });
    lot(() => {
      this.miners = minersView();
      return this.miners.group;
    });
    lot(wreckView);
    lot(shipView);
    lot(hulksView);
    lot(() => {
      this.rows = rowsView();
      this.group.add(this.rows.group);
      this.pipes = pipesView(phone);
      return this.pipes.group;
    });
    lot(furnacesView);
    lot(() => {
      this.dust = dustView(phone);
      return this.dust.group;
    });
    lot(() => {
      this.gale = galeView();
      return this.gale.mesh;
    });
    lot(() => {
      this.sights = sightsView();
      return this.sights.group;
    });
    lot(glassView);
    lot(linesView);
    lot(townView);
    lot(communeView);
    lot(() => {
      this.cable = cableView();
      return this.cable.group;
    });
    lot(startView);
    lot(exitView);
    lot(passageView);
    lot(capsulesView);
    lot(() => {
      this.carts = cartsView();
      return this.carts.group;
    });
    lot(() => {
      this.walkers = walkers();
      const pushers = this.carts?.people ?? [];
      const crowd = crowdView([...watchers(), ...this.walkers.people, ...pushers], phone);
      loadFolk()
        .then((shapes) => {
          crowd.dress(shapes);
          this.crowd = crowd;
        })
        .catch((e) => console.error('The people of the canyon did not load', e));
      return crowd.group;
    });
    lot(() => lettersView());
    lot(() => {
      this.fans = fansView(CANYON_TRACK, phone);
      return this.fans.group;
    });
    lot(() => {
      this.army = armyView(CANYON_TRACK, phone);
      return this.army.group;
    });
    lot(() => {
      this.stations = new StationsView(env, phone, false);
      return this.stations.group;
    });
    if (folk) later(this.makeFolk);
    later(() =>
      this.group.traverse((o) => {
        if (o.userData.mirror) this.mirrors.push(o);
      }),
    );
  }

  /** Its racers and the robots by the track. They take nearly as long to make as the canyon itself, and
   * nobody sees them from outside. */
  makeFolk = (): THREE.Object3D[] => {
    const { env, phone } = this;
    const folk = new THREE.Group();
    this.group.add(folk);
    later(() => {
      this.cast = new CanyonCast(env, phone);
      folk.add(this.cast.group);
    });
    later(() => {
      this.band = new RoadBand(CANYON_PLAY, env, {
        fine: !phone,
        floor: CANYON_TRACK.floor,
        scale: TALL / 2,
      });
      this.band.group.position.y = MARS_GROUND;
      this.band.group.traverse((o) => {
        const m = o instanceof THREE.Mesh ? o.material : null;
        // They share their metal, and the air goes on a metal once.
        if (m instanceof THREE.MeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
      });
      folk.add(this.band.group);
    });
    later(() => this.stations?.makeFolk());
    for (const id of RIDER_IDS)
      later(() => {
        this.riders.set(id, onBike(id, env, !phone));
      });
    later(() => {
      this.pack = new RacePack(CANYON_TRACK, this.riders, phone ? DUST.phone : DUST.desk);
      folk.add(this.pack.group);
    });
    return [folk];
  };

  /** `rally` is the race you are in when it is this one. */
  update(
    rally: Rally | null,
    t: number,
    dt: number,
    tall: number,
    camera: THREE.Camera,
    own?: Own,
  ) {
    const { canyon, cave } = downIn(camera.position);
    AIR.uCanyon.value = canyon * (1 - 0.5 * smooth(0, 160, cave));
    const { s } = onCanyon(camera.position.x, camera.position.z);
    this.dark = canyon * smooth(-20, 90, cave);
    AIR.uMine.value = canyon * smooth(0, 110, cave) * (1 - hallAt(s));
    // The still water's other side: only where there is water before you.
    for (const m of this.mirrors)
      m.visible = canyon > 0.3 && s > MIRROR.from - 170 && s < MIRROR.to - 45;
    this.mine?.update(rally && rally.phase === 'race' ? yourRacer(rally).next : -1);
    const you = rally ? yourRacer(rally) : null;
    const spot = you ? onCanyon(you.pos[0], you.pos[2]) : null;
    const place = spot ? spot.s : s;
    this.along = canyon > 0.3 ? place : null;
    this.shine(you, canyon, s, place, camera);
    if (this.dark > 0) this.deep?.update(t, dt, you ? place : null);
    const inside = this.dark > 0;
    if (this.lamps) this.lamps.group.visible = inside;
    if (this.veins) this.veins.mesh.visible = inside;
    if (inside) {
      this.lamps?.update(t);
      this.veins?.update(place);
    }
    this.blast = this.pipes?.update(rally, t) ?? null;
    this.rows?.update(rally);
    if (this.dust) {
      this.dust.group.visible = canyon > 0;
      this.dust.update(you);
    }
    this.blow(you, canyon, s, dt);
    this.cable?.update(dt, you ? place : null);
    this.walkers?.update(dt, you?.pos ?? null);
    this.carts?.update(dt, spot, s);
    this.crowd?.update(camera);
    this.miners?.update(t, dt, you ? place : null, s);
    this.pack?.update(rally, t, dt, tall, own);
    if (you) this.you.set(...you.pos);
    else this.you.copy(camera.position);
    this.cast?.update(t, camera.position, this.you);
    if (this.stations) this.stations.away = own?.team ?? null;
    if (canyon > 0)
      this.stations?.update(t, dt, camera.position, {
        into: own?.into ?? null,
        talking: own?.team ?? null,
      });
    if (canyon > 0) this.band?.step([this.you.x, this.you.z], dt);
  }

  /** What goes off at the start this step (race-launch.ts). */
  get launched() {
    return this.pack?.launch.heard ?? null;
  }

  /** The storm of the last lap: down in the canyon, less where there is a roof over you. */
  private blow(you: Racer | null, canyon: number, s: number, dt: number) {
    const roof = Math.max(this.dark, 0.6 * inPassage(s));
    const gale = you
      ? canyon * galeAt(you.way, CANYON_TRACK.length, CANYON_TRACK.laps) * (1 - 0.9 * roof)
      : 0;
    AIR.uGale.value = gale;
    AIR.uBlown.value += dt * (1 + 5 * gale);
    this.gale?.update(gale);
    this.sights?.update(gale, dt);
  }

  /** Your own lamp in the dark passage: on your racer, or on whatever you look out of. */
  private shine(you: Racer | null, canyon: number, s: number, place: number, camera: THREE.Camera) {
    const seen = canyon > 0 && s > BLACK.from - 450 && s < BLACK.to + 500;
    AIR.uBlack.value = seen ? 1 : 0;
    const to = AIR.uLampTo.value;
    if (you) to.set(Math.sin(you.yaw), -0.05, Math.cos(you.yaw)).normalize();
    else camera.getWorldDirection(to);
    const at = you ? this.you.set(...you.pos) : camera.position;
    // It comes on a little before the dark does.
    const on = seen ? Math.max(blackAt(place), blackAt(place + 40)) : 0;
    AIR.uLamp.value.set(at.x + to.x * 1.5, at.y + 1.2, at.z + to.z * 1.5, on);
  }
}
