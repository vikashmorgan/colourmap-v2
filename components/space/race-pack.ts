/**
 * The racers of a race on Mars and all they throw up: the rivals waiting on the grid, then dust,
 * spray, tracks in the sand, flames and long shadows. The Mars Rally's cars and the Canyon Race's
 * hover bikes (docs/specs/drive-canyon-race.md) are both one of these. Rules: lib/art/space-rally.ts.
 */

import * as THREE from 'three';
import { fireMaterial, glowSprite } from '@/components/drive/vehicles';
import { FIRES } from '@/lib/art/drive-design';
import type { RaceTrack, RivalId } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { revAt } from '@/lib/art/space-race-launch';
import type { TeamId } from '@/lib/art/space-race-stations';
import { newRally, RACERS, type Racer, type RacerId, type Rally } from '@/lib/art/space-rally';
import { type LaunchView, launchView, type Plume } from './race-launch';
import { buildCar, type CarId } from './rally-cars';
import { Dust, LongShadow, Tracks } from './rally-fx';

/** How many puffs hang in the air at most: fewer on a phone. */
export const DUST = { desk: 620, phone: 280 };

/** The low trail of sand right behind a racer (asked 2026-12-29: "not too much that it blinds you when
 * you're behind"). Its puffs are small, so they may come close to the eye, and they are gone within
 * about two seconds. (The same day: "Add a bit of dust behind the racers": thicker, longer, higher.)
 * `share` of the cloud's puffs, how many a second at full speed, how big and how high (m, m/s), how long
 * they last (s), and how much of the racer's speed drags them along. */
export const TRAIL = {
  share: 3.5,
  rate: 240,
  size: [2.4, 2.2],
  up: [0.8, 2.6],
  life: [1.1, 1],
  drag: 0.68,
  /** Blown out from under those who wait on the grid: how many a second, and how fast (m/s). */
  wait: 20,
  blow: [2, 3.5],
  /** Those puffs are smaller, for the pack stands close and you see it through them. */
  thin: 0.6,
  /** Torn up as they pull away: how many a second more. */
  pull: 45,
};

/** What a rival rides. */
export interface Ridden {
  group: THREE.Group;
  /** Puts it where its racer is; `heat` 0..1 is how hard its flame burns. */
  update(c: Racer, t: number, dt: number, heat: number): void;
  tracks: Tracks;
  shadow: LongShadow;
  /** How much dust it throws, how wide, and from how far behind its middle (m). */
  dust: { heavy: number; wide: number; back: number };
  /** Where its fire leaves it. */
  plume: Plume;
}

interface Burn {
  group: THREE.Group;
  set(on: number, t: number): void;
}

/** A flame out of a pipe, pointing back (-z): a long body, a white core and a glow. */
function burner(width: number, length: number, seed: number): Burn {
  const group = new THREE.Group();
  const fire = FIRES.find((f) => f.id === 'blaze') ?? FIRES[0];
  const cones = (
    [
      [1, 1],
      [0.5, 0.55],
    ] as const
  ).map(([w, l], i) => {
    const mat = fireMaterial(fire, seed + i * 3.1);
    const m = new THREE.Mesh(new THREE.ConeGeometry(width * w, 1, 14, 4, true), mat);
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 7;
    group.add(m);
    return { mat, l };
  });
  const glow = glowSprite('#ff9a40', width * 9, 0.7);
  group.add(glow);
  return {
    group,
    set(on, t) {
      group.visible = on > 0.02;
      if (!group.visible) return;
      for (const c of cones) {
        c.mat.uniforms.uTime.value = t;
        c.mat.uniforms.uPower.value = 0.6 + 0.8 * on;
        c.mat.uniforms.uLenK.value = length * on * c.l;
      }
      (glow.material as THREE.SpriteMaterial).opacity = 0.7 * on;
    },
  };
}

/** One of the rally's three cars. */
export function inCar(id: CarId): Ridden {
  const car = buildCar(id);
  const big = id === 'ox';
  const burns = car.pipes.map((p, i) => {
    const b = burner(car.flame, big ? 2.4 : 5, i * 2.3);
    b.group.position.copy(p);
    // The truck's stacks burn upward.
    if (big) b.group.rotation.x = Math.PI / 2;
    car.group.add(b.group);
    b.set(0, 0);
    return b;
  });
  const mid = car.pipes.reduce((s, p) => s.add(p), new THREE.Vector3());
  mid.divideScalar(car.pipes.length);
  return {
    group: car.group,
    // The truck's tail blows from under it, not out of its stacks.
    plume: {
      group: car.group,
      at: big ? new THREE.Vector3(0, 1.1, -4.2) : mid,
      spread: big ? 0.9 : Math.max(...car.pipes.map((p) => Math.abs(p.x - mid.x))),
      size: big ? 1.7 : 1.25,
    },
    update(c, t, dt, heat) {
      car.group.position.set(...c.pos);
      car.group.rotation.set(-c.pitch, c.yaw, 0, 'YXZ');
      car.update(c.speed, dt, c.roll);
      burns.forEach((b, i) => {
        b.set(heat, t + i);
      });
    },
    tracks: new Tracks(car.tracks.x + car.tracks.w / 2, 0.24),
    shadow: new LongShadow(big ? 4.4 : 3.8, big ? 9 : 6, big ? 4 : id === 'needle' ? 1.5 : 2),
    dust: { heavy: big ? 1.5 : 1, wide: 1.5, back: big ? 4 : 2.4 },
  };
}

/** What the scene knows of you: where the fire leaves your bike (your ship has its own), and whether
 * the drone still films. */
export interface Own {
  plume: Plume | null;
  film: boolean;
  /** Seconds into the film, or null after it. */
  into?: number | null;
  /** The team whose station you stand at now (pit-view.ts). */
  team?: TeamId | null;
  /** After the race (race-finale.ts): the riders and the lights make room for the winners. */
  party?: boolean;
}
const ALONE: Own = { plume: null, film: false };

interface Pack {
  id: RacerId;
  /** Null for you: the scene draws your ship or your bike. */
  on: Ridden | null;
  heat: number;
  tracks: Tracks;
  shadow: LongShadow;
  dust: Ridden['dust'];
  /** Puffs owed: a share of one each step. */
  owed: number;
  owedTrail: number;
  wasAir: boolean;
  /** How fast it was a step ago (m/s). */
  was: number;
}

export class RacePack {
  readonly group = new THREE.Group();
  private packs: Pack[];
  private dust: Dust;
  private trail: Dust;
  private racing = false;
  /** The fire behind the engines and at the go. */
  readonly launch: LaunchView;

  constructor(
    readonly track: RaceTrack,
    rivals: ReadonlyMap<RivalId, Ridden>,
    puffs: number,
  ) {
    this.dust = new Dust(puffs);
    this.trail = new Dust(Math.round(puffs * TRAIL.share), 'trail');
    this.launch = launchView(track, puffs < DUST.desk);
    this.group.add(this.dust.points, this.trail.points, this.launch.group);
    const pack = (id: RacerId, on: Ridden | null): Pack => {
      const tracks = on?.tracks ?? new Tracks(2.1, 0);
      const shadow = on?.shadow ?? new LongShadow(3.8, 6, 2);
      this.group.add(tracks.mesh, shadow.mesh);
      if (on) this.group.add(on.group);
      const dust = on?.dust ?? { heavy: 1, wide: 1, back: 2.4 };
      return {
        id,
        on,
        heat: 0,
        tracks,
        shadow,
        dust,
        owed: 0,
        owedTrail: 0,
        wasAir: false,
        was: 0,
      };
    };
    this.packs = [...[...rivals].map(([id, on]) => pack(id, on)), pack('you', null)];
    this.park();
  }

  /** They wait on the grid for you. */
  park() {
    this.racing = false;
    const parked = newRally(this.track);
    this.dust.clear();
    this.trail.clear();
    for (const p of this.packs) {
      p.tracks.clear();
      p.tracks.mesh.visible = false;
      p.heat = 0;
      const c = parked.racers.find((r) => r.id === p.id);
      // One waits elsewhere, to stand in for whom you race as.
      p.shadow.mesh.visible = !!c && p.id !== 'you';
      if (p.on) p.on.group.visible = !!c;
      if (c && p.on) this.place(p, c, 0, 0);
    }
  }

  private place(p: Pack, c: Racer, t: number, dt: number) {
    p.on?.update(c, t, dt, p.heat);
    p.shadow.update(c.pos[0], c.pos[1], c.pos[2], c.yaw);
  }

  /** `tall` is the picture's height in pixels, for the size of the puffs. */
  update(rally: Rally | null, t: number, dt: number, tall: number, own: Own = ALONE) {
    const lights = this.launch.group.getObjectByName('start lights');
    if (lights) lights.visible = !own.party;
    if (own.party) {
      // Whatever comes next puts them back.
      this.racing = true;
      this.launch.update(null, t, []);
      for (const p of this.packs) {
        if (p.on) p.on.group.visible = false;
        p.tracks.mesh.visible = p.shadow.mesh.visible = false;
      }
      this.dust.clear();
      this.trail.clear();
      return;
    }
    if (!rally) {
      this.launch.update(null, t, []);
      if (this.racing) this.park();
      return;
    }
    if (!this.racing) {
      this.racing = true;
    }
    const rev = revAt(rally, own.film);
    for (const p of this.packs) {
      const c = rally.racers.find((r) => r.id === p.id);
      // Whoever you race as is not there twice.
      if (p.on) p.on.group.visible = !!c;
      p.tracks.mesh.visible = p.shadow.mesh.visible = !!c;
      if (!c) continue;
      p.heat += (Math.max(c.flame ? 1 : 0, rev) - p.heat) * Math.min(1, dt * 9);
      this.place(p, c, t, dt);
      p.tracks.update(c.pos[0], c.pos[2], c.yaw, !c.air && !c.wet && c.speed > 4, dt);
      this.kick(p, c, dt, rally.phase === 'pit');
    }
    this.launch.update(
      rally,
      t,
      rally.racers.map((c) => {
        const p = this.packs.find((q) => q.id === c.id);
        // Some fire at any speed, more with the flame lit.
        const pace = Math.min(1, c.speed / (130 * (this.track.pace ?? 1)));
        const plume = c.id === 'you' ? own.plume : (p?.on?.plume ?? null);
        return { plume, heat: Math.max(0.42 * pace, p?.heat ?? 0) };
      }),
    );
    this.dust.update(dt, tall);
    this.trail.update(dt, tall);
  }

  /** What a racer throws up this step: dust off its back, more in a slide or a landing; water. */
  private kick(p: Pack, c: Racer, dt: number, holds: boolean) {
    // Held still for the stop after lap one: nobody throws anything up.
    if (holds) return;
    const landed = p.wasAir && !c.air;
    p.wasAir = c.air;
    // How hard it pulls away: a start tears more sand up than riding does.
    const pull = dt > 0 && c.speed < 60 ? Math.min(1, Math.max(0, (c.speed - p.was) / dt / 30)) : 0;
    p.was = c.speed;
    if (c.air) return;
    const slide = Math.min(1, Math.abs(Math.sin(c.yaw - c.heading)) * 3);
    this.drag(p, c, dt, slide, landed, pull);
    const { heavy, wide, back } = p.dust;
    // A phone's smaller cloud is made of fewer puffs, so each still lives its whole life.
    const thick = this.dust.size / DUST.desk;
    p.owed +=
      thick *
      (dt * (c.speed / (130 * (this.track.pace ?? 1))) * (30 + 22 * slide + (c.flame ? 10 : 0)) +
        dt * pull * TRAIL.pull +
        (landed ? 12 : 0));
    const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    const from = new THREE.Vector3();
    const go = new THREE.Vector3();
    while (p.owed >= 1) {
      p.owed--;
      const s = Math.random() < 0.5 ? -1 : 1;
      const x = s * wide * (0.7 + 0.5 * Math.random());
      // Spread along the way it came this step, so the trail never breaks into beads.
      const lag = back + Math.random() * c.speed * dt;
      from.set(c.pos[0] - fx * lag + fz * x, 0, c.pos[2] - fz * lag - fx * x);
      from.y = MARS_GROUND + this.track.floor(from.x, from.z) + 1.3;
      const throwBack = 0.16 * c.speed;
      go.set(
        fx * throwBack + (Math.random() - 0.5) * 7 + fz * s * (c.wet ? 7 : 2.5),
        (c.wet ? 9 : 2.4) + Math.random() * 3.5,
        fz * throwBack + (Math.random() - 0.5) * 7 - fx * s * (c.wet ? 7 : 2.5),
      );
      if (c.wet) this.dust.puff(from, go, 2.6 * heavy, 0.9 + 0.4 * Math.random(), 'spray');
      else this.dust.puff(from, go, (4 + 3.4 * Math.random()) * heavy, 2.4 + 2.2 * Math.random());
    }
  }
  /** The low trail: sand sucked along behind it, on whatever it rides. */
  private drag(p: Pack, c: Racer, dt: number, slide: number, landed: boolean, pull: number) {
    if (c.wet) return;
    const fast = c.speed / (130 * (this.track.pace ?? 1));
    const thick = this.trail.size / (DUST.desk * TRAIL.share);
    p.owedTrail +=
      thick * (dt * Math.min(1.3, fast) * TRAIL.rate * (1 + 0.5 * slide) + (landed ? 14 : 0));
    p.owedTrail += thick * dt * pull * TRAIL.pull;
    const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    const { heavy, wide, back } = p.dust;
    const waits = c.speed < 1 && !!p.on;
    if (waits) p.owedTrail += thick * dt * TRAIL.wait;
    const some = ([least, more]: number[]) => least + more * Math.random();
    const from = new THREE.Vector3();
    const go = new THREE.Vector3();
    while (p.owedTrail >= 1) {
      p.owedTrail--;
      const s = Math.random() < 0.5 ? -1 : 1;
      const x = s * wide * (0.3 + 0.7 * Math.random());
      const lag = back * 0.6 + Math.random() * c.speed * dt;
      from.set(c.pos[0] - fx * lag + fz * x, 0, c.pos[2] - fz * lag - fx * x);
      // In the ship and the pipes the sand lies high over the desert.
      from.y =
        0.3 +
        (c.deck ? c.pos[1] - RACERS[c.id].ride : MARS_GROUND + this.track.floor(from.x, from.z));
      if (waits) {
        // Its jets keep it off the ground, and the sand flies out behind it and to both sides.
        const blow = some(TRAIL.blow);
        go.set(-fx * blow + fz * s * blow, 0.5 + 0.6 * Math.random(), -fz * blow - fx * s * blow);
        this.trail.puff(from, go, TRAIL.thin * some(TRAIL.size) * heavy, some(TRAIL.life));
        continue;
      }
      const along = TRAIL.drag * c.speed * (0.8 + 0.4 * Math.random());
      const out = s * (1 + 3 * Math.random());
      go.set(fx * along + fz * out, some(TRAIL.up), fz * along - fx * out);
      this.trail.puff(from, go, some(TRAIL.size) * heavy, some(TRAIL.life));
    }
  }
}
