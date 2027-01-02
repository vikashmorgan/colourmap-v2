/**
 * The race round the Rebel camp, drawn (docs/specs/drive-camp-race.md): your hover bike, four of the gang,
 * and a way that answers you: water that opens behind you, mushrooms that light up, and sand
 * that stands up.
 * The rules are lib/art/camp-race.ts.
 */

import * as THREE from 'three';
import { type Biker, DUST_RIDERS_GANG } from '@/components/mothership/biker-cast';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { type BikeView, PARKED } from '@/components/ride/bike-kit';
import { BikeScene } from '@/components/ride/bike-scene';
import { buildHoverBike } from '@/components/ride/hover-bike';
import { liftRocks, type RideWorld } from '@/components/ride/world';
import { AIR, inAir } from '@/components/space/mars-air';
import { lightMars } from '@/components/space/mars-night';
import { later } from '@/components/space/slices';
import { fromFar } from '@/components/story/rebels/far-bike';
import type { RaceStatus } from '@/components/story/rebels/race-scene';
import { across, FLOAT, feel, STILL } from '@/lib/art/bike-ride';
import { among, type CampLand, hueAt } from '@/lib/art/camp-land';
import {
  ASTRAY,
  COUNT,
  campBike,
  follow,
  LONG,
  LOOP,
  newRace,
  onLine,
  START_S,
  stepRace,
  wayOn,
  yourStart,
} from '@/lib/art/camp-race';
import { type GangRace, type RaceEvent, RIVALS, type RivalId } from '@/lib/art/gang-race';
import { colourAt, RIDERS, Wake } from './glow';
import { type CampView, campView, digCamp } from './race-land';
import { Spray } from './water';

/** Of the gang (biker-cast.ts), who rides. */
const LOOKS: Record<RivalId, number> = { leader: 0, bell: 2, bulldog: 3, hammer: 4 };
/** Along the grid before the numbers begin, and after you are home (s). */
const FILM = 5.2;
const AFTER = 3.4;
/** The evening of the race. */
const DUSK = 0.42;
const bike3 = new THREE.Vector3();
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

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
}

export class CampRaceScene extends BikeScene {
  onRace: (s: RaceStatus) => void = () => {};
  onTale: (e: RaceEvent | { type: 'over'; place: number }) => void = () => {};
  readonly race: GangRace;
  private place: CampView;
  private wake = new Wake();
  private spray: Spray;
  /** The mushrooms' own light on you. */
  private lamp = new THREE.PointLight(0xffffff, 0, 46, 1.4);
  /** How deep in the aliens' valley you are, 0 to 1. */
  private under = 0;
  private owing: number[] = [];
  private tall = 800;
  private rivals: Rival[] = [];
  /** Seconds of the film before, and since you came home. */
  private before = 0;
  private since = 0;
  private told = false;
  private shown = '';

  constructor(canvas: HTMLCanvasElement, opts: { world: RideWorld; autoplay?: boolean }) {
    const camp: CampLand = digCamp(opts.world);
    super(canvas, {
      autoplay: false,
      bike: 'vintage',
      world: opts.world,
      begin: yourStart(),
      plain: true,
    });
    this.bike.feel = campBike();
    const eggs = this.world.group.getObjectByName('eggs');
    if (eggs) eggs.visible = false;
    this.race = newRace(this.phone);
    // The stones lay on the dunes that were there before.
    const rocks = this.world.group.getObjectByName('rocks');
    if (rocks) liftRocks(rocks as THREE.Group, this.world.ground);
    this.spray = new Spray(this.phone ? 260 : 800);
    this.place = campView(this.world, camp, this.wake, this.env, !this.phone);
    this.scene.add(this.place.group, this.spray.points, this.lamp);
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
        this.rivals.push({ id, view, far, y: 0, yaw: 0, lean: 0, side: 0, burn: 0.1 });
      });
    if (opts.autoplay) this.start();
  }

  /** The line it is ridden on, for whoever steers it by itself. */
  readonly line = onLine;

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
    } else for (const e of stepRace(race, this.bike.pos, dt)) this.onTale(e);
    // `step` is called once while the ride under it is still being made.
    if (!this.place) return;
    this.others(dt);
    this.filmed();
    this.place.update(this.t, this.camera);
    this.woken(dt);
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
      r.yaw = first ? yaw : r.yaw + wrap(yaw - r.yaw) * k;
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
  /** Tells the water, the mushrooms and the sand where everybody is. */
  private woken(dt: number) {
    const { wake, bike, race } = this;
    const { land } = this.world;
    const first = race.you.s < START_S + LOOP;
    const round = race.you.s % LOOP;
    wake.uT.value = this.t;
    wake.uYou.value.set(race.t > 0 ? round : -9999, first ? 0 : 1);
    const all = [
      { at: bike.pos, yaw: bike.heading, speed: Math.abs(bike.speed), y: bike.y },
      ...this.rivals.map((r) => {
        const me = race.rivals.find((o) => o.id === r.id);
        const { x, y, z } = r.view.group.position;
        return { at: [x, z] as [number, number], yaw: r.yaw, speed: me?.speed ?? 0, y };
      }),
    ];
    for (let i = 0; i < RIDERS; i++) {
      const o = all[i];
      if (!o) continue;
      const fast = Math.min(1, o.speed / 40);
      const floor = land.floor(...o.at);
      const low = Math.max(0, 1 - Math.max(0, o.y - floor - FLOAT) / 3);
      wake.uRide.value[i].set(o.at[0], o.at[1], o.yaw, fast * low);
      // The jets throw the water up in two fans behind them.
      if (!land.wet?.(...o.at) || low < 0.2) continue;
      if (this.camera.position.distanceToSquared(bike3.set(o.at[0], o.y, o.at[1])) > 9000) continue;
      this.owing[i] =
        (this.owing[i] ?? 0) + dt * (this.phone ? 90 : 260) * fast * low * (i ? 0.5 : 1);
      const [s, c] = [Math.sin(o.yaw), Math.cos(o.yaw)];
      while (this.owing[i] >= 1) {
        this.owing[i]--;
        const side = Math.random() < 0.5 ? -1 : 1;
        const lag = 0.9 + Math.random() * o.speed * dt;
        const out = side * (1.5 + 4.5 * Math.random()) * (0.4 + fast);
        const on = o.speed * (0.25 + 0.35 * Math.random());
        this.spray.throwUp(
          o.at[0] - s * lag + c * side * 0.4,
          floor + 0.05,
          o.at[1] - c * lag - s * side * 0.4,
          s * on + c * out,
          (1.2 + 3.4 * Math.random()) * (0.4 + 0.8 * fast),
          c * on - s * out,
        );
      }
    }
    this.spray.update(dt, this.tall);
    this.place.grove?.update(
      dt,
      race.t > 0 ? round : -9999,
      !first,
      race.rivals.map((r) => r.s),
      this.tall,
    );
    this.under = among(round);
    colourAt(hueAt(round + 6), this.lamp.color);
    this.lamp.intensity = 57 * this.under;
    const { at } = onLine(race.you.s + 7, Math.sin(this.t * 0.7) * 3);
    this.lamp.position.set(at[0], bike.y + 5.5, at[1]);
  }
  private evening() {
    // Under the caps it is dark already; over the sand behind them the sun stands low again.
    AIR.uDusk.value = DUSK * (1 - 0.7 * this.under);
    AIR.uNight.value = 0.94 * this.under;
    lightMars(this.scene, this.sun, this.fill);
    this.sun.intensity *= (1 - 0.3 * DUSK) * (1 - 0.3 * this.under);
    this.fill.intensity *= (1 - 0.35 * DUSK) * (1 - 0.3 * this.under);
  }
  resize(w: number, h: number) {
    super.resize(w, h);
    this.tall = Math.max(1, h) * this.renderer.getPixelRatio();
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
    AIR.uDusk.value = 0;
    AIR.uNight.value = 0;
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
