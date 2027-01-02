/**
 * The bikers' race, drawn (docs/specs/drive-story-rebels.md): your own hover bike as you ride it over
 * the dunes, four of the gang with you, and the line out to the station, the camp and the lake. The
 * rules are lib/art/gang-race.ts.
 */

import * as THREE from 'three';
import { type Biker, DUST_RIDERS_GANG } from '@/components/mothership/biker-cast';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { type BikeView, PARKED } from '@/components/ride/bike-kit';
import { BikeScene } from '@/components/ride/bike-scene';
import { buildHoverBike } from '@/components/ride/hover-bike';
import type { RideWorld } from '@/components/ride/world';
import { AIR, inAir } from '@/components/space/mars-air';
import { later } from '@/components/space/slices';
import { across, FLOAT, feel, STILL } from '@/lib/art/bike-ride';
import {
  ASTRAY,
  COUNT,
  follow,
  type GangRace,
  LONG,
  newRace,
  onLine,
  type RaceEvent,
  RIVALS,
  type RivalId,
  START_S,
  stepRace,
  tuned,
  wayOn,
  yourStart,
} from '@/lib/art/gang-race';
import { TUNED, type Tune } from '@/lib/art/rebel-shop';
import { isPhone } from '@/lib/art/space-quality';
import { fromFar } from './far-bike';
import { digLand, type RaceLand, raceLand } from './race-land';

export interface RaceStatus {
  /** A film before the start and after the end; between them you ride. */
  phase: 'film' | 'count' | 'ride' | 'home';
  count: number;
  place: number;
  riders: number;
  /** How far along you are (0 to 1). */
  along: number;
  /** Kilometres an hour. */
  speed: number;
  ready: boolean;
  /** You have left the line: which way it is (radians, + to your right). */
  back: number | null;
}

/** Of the gang (biker-cast.ts), who rides. */
const LOOKS: Record<RivalId, number> = { leader: 0, bell: 2, bulldog: 3, hammer: 4 };
/** Along the grid before the numbers begin, and after you are home (s). */
const FILM = 5.2;
const AFTER = 3.4;
/** The evening of the race. */
const DUSK = 0.42;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The dust behind another is thrown up when he is this near (m). */
const DUSTY = 90;
/** From this far off nobody sees the small things on another's bike (m): on a computer, on a phone. */
const PLAIN_FROM = { fine: 24, phone: 13 };

interface Rival {
  id: RivalId;
  view: BikeView;
  /** The same bike and rider from afar: one drawing for each of its stuffs. */
  far: THREE.Group;
  y: number;
  yaw: number;
  lean: number;
  /** How far the hillside leans it over. */
  side: number;
  burn: number;
  /** Puffs of dust still to throw. */
  owed: number;
}

export class RaceScene extends BikeScene {
  onRace: (s: RaceStatus) => void = () => {};
  onTale: (e: RaceEvent | { type: 'over'; place: number }) => void = () => {};
  readonly race: GangRace;
  private place: RaceLand;
  private rivals: Rival[] = [];
  /** Seconds of the film before, and since you came home. */
  private before = 0;
  private since = 0;
  private told = false;
  private shown = '';

  constructor(
    canvas: HTMLCanvasElement,
    opts: { world: RideWorld; tune?: Tune; autoplay?: boolean },
  ) {
    const tune = opts.tune ?? 'steady';
    const dug = digLand(
      opts.world,
      !isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false),
    );
    super(canvas, {
      autoplay: false,
      bike: 'vintage',
      coat: TUNED[tune],
      world: opts.world,
      begin: yourStart(),
      plain: true,
      shade: 32,
    });
    this.bike.feel = tuned(tune);
    const eggs = this.world.group.getObjectByName('eggs');
    if (eggs) eggs.visible = false;
    this.race = newRace(this.phone);
    this.place = raceLand(this.world, dug, this.env, !this.phone);
    this.scene.add(this.place.group);
    for (const { id } of this.race.rivals as { id: RivalId }[])
      later(() => {
        const him = RIVALS.find((r) => r.id === id) as (typeof RIVALS)[number];
        const view = buildHoverBike(this.env, false, him.bike);
        view.seat(
          rebelRobot('plain', this.env, (DUST_RIDERS_GANG[LOOKS[id]] as Biker).choice, false),
        );
        warm(view.group);
        view.update(PARKED);
        const far = fromFar(view.group);
        this.scene.add(view.group, far);
        this.rivals.push({ id, view, far, y: 0, yaw: 0, lean: 0, side: 0, burn: 0.1, owed: 0 });
      });
    if (opts.autoplay) this.start();
  }

  /** Past the film. */
  skip() {
    if (this.before < FILM) this.before = FILM;
  }
  get phase(): RaceStatus['phase'] {
    if (this.race.over) return 'home';
    if (this.before < FILM) return 'film';
    return this.race.t < 0 ? 'count' : 'ride';
  }

  step(dt: number) {
    const { race } = this;
    const pad = this.pad;
    const was = this.phase;
    // Before the start you may rev it, but it goes nowhere; at home it rolls out by itself.
    if (was === 'film' || was === 'count') this.pad = STILL;
    if (was === 'home') this.pad = { x: 0, y: this.since < 0.4 ? 0.2 : -0.5 };
    if (was === 'home' && this.bike.speed < 1) this.pad = STILL;
    super.step(dt);
    this.pad = pad;
    if (was === 'film') this.before += dt;
    else if (was === 'home') {
      this.since += dt;
      if (this.since > AFTER && !this.told) {
        this.told = true;
        this.onTale({ type: 'over', place: race.place });
      }
    } else
      for (const e of stepRace(race, this.bike.pos, dt)) {
        if (e.type === 'ring') this.bike.rest = 0;
        this.onTale(e);
      }
    // `step` is called once while the ride under it is still being made.
    if (!this.place) return;
    this.others(dt);
    this.filmed();
    this.place.update(this.t, this.camera);
    this.evening();
    this.say();
  }
  fire(): boolean {
    return this.phase === 'ride' ? super.fire() : false;
  }
  leap(): boolean {
    return this.phase === 'ride' ? super.leap() : false;
  }

  /** The gang, on the line where the rules have them. */
  private others(dt: number) {
    const { land } = this.world;
    for (const r of this.rivals) {
      const me = this.race.rivals.find((o) => o.id === r.id);
      if (!me) continue;
      const spot = onLine(me.s, me.off);
      const ahead = onLine(me.s + 6, me.off);
      const y = feel(land, spot.at, spot.yaw) + FLOAT;
      const k = dt > 0 ? 1 - Math.exp(-9 * dt) : 1;
      const first = r.y === 0;
      r.y = first ? y : Math.max(y - 0.15, r.y + (y - r.y) * k);
      const yaw = Math.atan2(ahead.at[0] - spot.at[0], ahead.at[1] - spot.at[1]);
      const to = me.s >= LONG - 7 ? spot.yaw : yaw;
      r.yaw = first ? to : r.yaw + wrap(to - r.yaw) * k;
      const lean = Math.max(-0.7, Math.min(0.7, spot.bend * me.speed * me.speed * 0.045));
      r.lean += (lean - r.lean) * Math.min(1, dt * 4);
      const gas = me.speed > 1 ? 0.75 : 0.1 + 0.25 * Math.max(0, Math.sin(this.t * 3 + r.yaw * 9));
      r.burn += (gas - r.burn) * Math.min(1, dt * 6);
      const nose = Math.atan2(
        land.floor(...ahead.at) - land.floor(...onLine(me.s - 6, me.off).at),
        12,
      );
      const g = r.view.group;
      g.position.set(spot.at[0], r.y + 0.04 * Math.sin(this.t * 2 + r.burn), spot.at[1]);
      const away = this.camera.position.distanceTo(g.position);
      if (away < 200) r.side += (across(land, spot.at, r.yaw) - r.side) * k;
      g.rotation.set(-nose, r.yaw, r.side - r.lean, 'YXZ');
      g.visible = away < PLAIN_FROM[this.phone ? 'phone' : 'fine'];
      r.far.visible = !g.visible && away < 900;
      r.far.position.copy(g.position);
      r.far.rotation.copy(g.rotation);
      // You ride in the furrows of whoever is ahead.
      this.ruts.go(r.id, ...spot.at, me.speed > 1.5 && away < 420 ? 0.85 : 0);
      if (away < DUSTY && me.speed > 8) this.dusty(r, spot, me.speed, dt);
      if (!g.visible) continue;
      r.view.update({
        ...PARKED,
        t: this.t,
        burn: r.burn,
        steer: Math.max(-1, Math.min(1, spot.bend * 40)),
        lean: 0.2 + 0.2 * Math.min(1, me.speed / 45),
        roll: r.lean,
        // On the grid they look at you.
        look: me.speed < 1 ? 0.5 * Math.sin(this.t * 0.9 + r.yaw * 5) : 0,
      });
    }
  }

  /** The sand his jets throw up behind him. */
  private dusty(
    r: Rival,
    { at: [x, z] }: { at: readonly [number, number] },
    speed: number,
    dt: number,
  ) {
    r.owed += dt * (this.phone ? 7 : 20) * Math.min(1, speed / 40);
    const [s, c] = [Math.sin(r.yaw), Math.cos(r.yaw)];
    for (; r.owed >= 1; r.owed--) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const lag = 1.4 + Math.random() * speed * dt;
      const at = new THREE.Vector3(x - s * lag + c * side * 0.6, 0, z - c * lag - s * side * 0.6);
      at.y = this.world.land.floor(at.x, at.z) + 0.2;
      const out = side * (1 + 2 * Math.random());
      const go = new THREE.Vector3(-s * 4 + c * out, 1 + 1.6 * Math.random(), -c * 4 - s * out);
      this.dust.puff(at, go, 1.5 + Math.random(), 1 + 0.9 * Math.random());
    }
  }

  /** Before the start and after the end somebody else holds the camera. */
  private filmed() {
    const { phase, camera } = this;
    const { floor } = this.world.land;
    const look = (
      at: readonly [number, number],
      up: number,
      to: readonly [number, number],
      high: number,
    ) => {
      camera.up.set(0, 1, 0);
      camera.position.set(at[0], floor(...at) + up, at[1]);
      camera.lookAt(to[0], floor(...to) + high, to[1]);
    };
    if (phase === 'film') {
      const u = this.before / FILM;
      if (u < 0.55) {
        // Along their noses, close by.
        const k = u / 0.55;
        look(onLine(START_S + 3.4, 8 - 13 * k).at, 1.5, onLine(START_S - 7, 2.6 - 5 * k).at, 1.35);
      } else {
        // And from the arch over all of them, out into the desert.
        const k = (u - 0.55) / 0.45;
        look(onLine(START_S - 24 - 3 * k, 2.5).at, 4.4 + 1.6 * k, onLine(START_S + 30).at, 2.4);
      }
    }
    if (phase === 'home') {
      const { pos, yaw } = this.bike;
      const a = yaw + 0.7 + 0.28 * this.since;
      const r = 6.4;
      look([pos[0] + Math.sin(a) * r, pos[1] + Math.cos(a) * r], 1.7, pos, 1.6);
    }
  }
  private evening() {
    AIR.uDusk.value = DUSK;
    this.sun.intensity *= 1 - 0.3 * DUSK;
    this.fill.intensity *= 1 - 0.35 * DUSK;
  }

  now(): RaceStatus {
    const { race, bike, phase } = this;
    const { far } = follow(race.you.s, bike.pos);
    return {
      phase,
      count: Math.min(COUNT, race.count),
      place: race.place,
      riders: race.rivals.length + 1,
      along: Math.round((race.you.s / LONG) * 200) / 200,
      speed: Math.round((Math.abs(bike.speed) * 3.6) / 2) * 2,
      ready: bike.boost === 0 && bike.rest === 0,
      back:
        phase === 'ride' && far > ASTRAY * 0.6
          ? Math.round(wayOn(race, bike.pos, bike.yaw).side * 10) / 10
          : null,
    };
  }
  private say() {
    const s = this.now();
    const key = JSON.stringify(s);
    if (key === this.shown) return;
    this.shown = key;
    this.onRace(s);
  }

  dispose() {
    for (const { view } of this.rivals) view.dispose();
    this.place.dispose();
    AIR.uDusk.value = 0;
    super.dispose();
  }
}

/** Puts it in the Mars air, and gives it a shadow. */
function warm(g: THREE.Object3D) {
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.Material;
    if (!(m instanceof THREE.MeshStandardMaterial) || m.transparent) return;
    o.castShadow = true;
    if (!m.userData.air) inAir(m, { ownSand: true });
  });
}
