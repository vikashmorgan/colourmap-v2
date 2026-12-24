/**
 * The Mars Rally in the space scene (docs/specs/drive-space.md, "Round 25: the Mars Rally"): the
 * ground and its flags, always there over Mars, the three cars waiting on the grid, and while you
 * race, everything the four of you throw up. The rules are lib/art/space-rally.ts.
 */

import * as THREE from 'three';
import { fireMaterial, glowSprite } from '@/components/drive/vehicles';
import { FIRES } from '@/lib/art/drive-design';
import { MARS_GROUND } from '@/lib/art/space';
import { newRally, type Racer, type RacerId, type Rally, RIVALS } from '@/lib/art/space-rally';
import { RALLY_CRYSTALS } from '@/lib/art/space-rally-crystals';
import { GATES, LAKE, rallyFloor } from '@/lib/art/space-rally-land';
import { type CrystalField, crystalField } from './crystal-land';
import { inAir } from './mars-air';
import { buildCar, type CarView } from './rally-cars';
import { Dust, flagCloth, flagShape, LongShadow, Tracks } from './rally-fx';
import { AROUND, buttes, camps, lake, plain, stones } from './rally-land';
import { type WorksView, worksView } from './rally-works';

/** How many puffs hang in the air at most: fewer on a phone. */
export const DUST = { desk: 620, phone: 280 };
/** Puffs of factory smoke in the air at most. */
export const SMOKE = 56;
/** A gate's poles, and the cloth on them. */
const POLE = 17;
const CLOTH = 11;

/** Where your ship's flag is stepped: at its tail, to the left, leaning back. */
const YOUR_FLAG = { x: 1.15, y: 0.75, z: -1.1, pole: 3.3, cloth: 2.7 };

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

interface Pack {
  id: RacerId;
  car: CarView | null;
  burns: Burn[];
  /** 0..1, easing, so a flame grows and dies. */
  heat: number;
  tracks: Tracks;
  shadow: LongShadow;
  /** Puffs owed: a share of one each step. */
  owed: number;
  wasAir: boolean;
}

export class RallyView {
  readonly group = new THREE.Group();
  private time = { value: 0 };
  private packs: Pack[];
  private works: WorksView = worksView();
  /** The copper crystals, a field for each colony, so far ones are drawn the light way. */
  private crystals: CrystalField[] = RALLY_CRYSTALS.map((c) => {
    const f = crystalField(c.spots, { air: true });
    f.group.position.y = MARS_GROUND;
    return f;
  });
  /** The factories' smoke, always in the air. */
  private smoke = new Dust(SMOKE, 'smoke');
  private smokeOwed = 0;
  private dust: Dust;
  /** Your flag, flown only in the race; the scene keeps it on your ship. */
  readonly yourFlag = new THREE.Group();
  private fast = { value: 0 };
  private racing = false;
  private parked = newRally();

  constructor(phone = false) {
    this.group.userData.rally = true;
    this.group.add(
      plain(),
      buttes(phone ? AROUND.phone : AROUND.desk),
      stones(phone ? 380 : 620),
      lake(),
      camps(this.time),
    );
    this.group.add(this.gateFlags(), this.works.group, this.smoke.points);
    this.group.add(...this.crystals.map((c) => c.group));
    this.dust = new Dust(phone ? DUST.phone : DUST.desk);
    this.group.add(this.dust.points);
    this.packs = [...RIVALS, 'you' as const].map((id): Pack => {
      const car = id === 'you' ? null : buildCar(id);
      const big = id === 'ox';
      const burns = car
        ? car.pipes.map((p, i) => {
            const b = burner(car.flame, id === 'ox' ? 2.4 : 5, i * 2.3);
            b.group.position.copy(p);
            // The truck's stacks burn upward.
            if (big) b.group.rotation.x = Math.PI / 2;
            car.group.add(b.group);
            b.set(0, 0);
            return b;
          })
        : [];
      const tracks = car ? new Tracks(car.tracks.x + car.tracks.w / 2, 0.24) : new Tracks(2.1, 0);
      const shadow = new LongShadow(
        big ? 4.4 : 3.8,
        big ? 9 : 6,
        big ? 4 : id === 'needle' ? 1.5 : 2,
      );
      this.group.add(tracks.mesh, shadow.mesh);
      if (car) this.group.add(car.group);
      return { id, car, burns, heat: 0, tracks, shadow, owed: 0, wasAir: false };
    });
    this.buildYourFlag();
    this.park();
  }

  /** The poles and torn flags at every gate. */
  private gateFlags(): THREE.Group {
    const g = new THREE.Group();
    const spots = GATES.flatMap((gate) =>
      [-1, 1].map((side) => {
        const x = gate.x + Math.cos(gate.yaw) * side * gate.half;
        const z = gate.z - Math.sin(gate.yaw) * side * gate.half;
        // A flag in the lake stands on its bed.
        return new THREE.Vector3(x, MARS_GROUND + Math.max(rallyFloor(x, z), LAKE.level - 3), z);
      }),
    );
    const iron = inAir(new THREE.MeshLambertMaterial({ color: 0x3a2a20 }), { key: 'flag-pole' });
    const poles = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.16, 0.26, 1, 7),
      iron,
      spots.length,
    );
    const cloths = new THREE.InstancedMesh(flagShape(), flagCloth({ value: 0.35 }), spots.length);
    const o = new THREE.Object3D();
    spots.forEach((p, i) => {
      o.position.set(p.x, p.y + POLE / 2 - 0.5, p.z);
      o.scale.set(1, POLE + 1, 1);
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      poles.setMatrixAt(i, o.matrix);
      // They all stream the way the wind blows.
      o.position.set(p.x, p.y + POLE - CLOTH * 0.33, p.z);
      o.scale.set(CLOTH, CLOTH, CLOTH * 0.8);
      o.rotation.y = 2.75 + 0.3 * Math.sin(i * 2.1);
      o.updateMatrix();
      cloths.setMatrixAt(i, o.matrix);
    });
    poles.computeBoundingSphere();
    cloths.computeBoundingSphere();
    cloths.userData.flags = spots.length;
    g.add(poles, cloths);
    return g;
  }

  /** The torn flag you race under (his pictures: a red flag on a pole at the car's tail). */
  private buildYourFlag() {
    const f = YOUR_FLAG;
    const mast = new THREE.Group();
    const iron = inAir(
      new THREE.MeshStandardMaterial({ color: 0x4a382c, metalness: 0.7, roughness: 0.5 }),
    );
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.045, f.pole, 7), iron);
    pole.position.y = f.pole / 2;
    mast.add(pole);
    for (const k of [0.25, 0.55, 0.97]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.09, 8), iron);
      ring.position.y = f.pole * k;
      mast.add(ring);
    }
    const cloth = new THREE.Mesh(flagShape(), flagCloth(this.fast));
    cloth.scale.set(f.cloth, f.cloth, f.cloth);
    cloth.position.y = f.pole - f.cloth * 0.33;
    // It streams back, and out to the side, so you see it from behind.
    cloth.rotation.y = 0.62;
    mast.add(cloth);
    mast.position.set(f.x, f.y, f.z);
    mast.rotation.set(-0.2, 0, -0.14);
    this.yourFlag.add(mast);
    this.yourFlag.visible = false;
    this.yourFlag.userData.yourFlag = true;
    this.group.add(this.yourFlag);
  }

  /** The cars wait on the grid for you. */
  park() {
    this.racing = false;
    this.parked = newRally();
    this.dust.clear();
    this.yourFlag.visible = false;
    for (const p of this.packs) {
      p.tracks.clear();
      p.tracks.mesh.visible = false;
      p.heat = 0;
      p.shadow.mesh.visible = p.id !== 'you';
      const c = this.parked.racers.find((r) => r.id === p.id);
      if (c && p.car) this.place(p, c, 0);
    }
  }

  private place(p: Pack, c: Racer, dt: number) {
    if (!p.car) return;
    p.car.group.position.set(...c.pos);
    p.car.group.rotation.set(-c.pitch, c.yaw, 0, 'YXZ');
    p.car.update(c.speed, dt, c.roll);
    p.shadow.update(c.pos[0], c.pos[1], c.pos[2], c.yaw);
  }

  /** `tall` is the picture's height in pixels, for the size of the puffs. */
  update(rally: Rally | null, t: number, dt: number, tall: number, camera?: THREE.Camera) {
    this.time.value = t;
    this.works.update(t);
    if (camera) for (const c of this.crystals) c.update(t, camera);
    this.breathe(dt, tall);
    if (!rally) {
      if (this.racing) this.park();
      return;
    }
    if (!this.racing) {
      this.racing = true;
      for (const p of this.packs) {
        p.tracks.mesh.visible = true;
        p.shadow.mesh.visible = true;
      }
      this.yourFlag.visible = true;
    }
    for (const p of this.packs) {
      const c = rally.racers.find((r) => r.id === p.id);
      if (!c) continue;
      this.place(p, c, dt);
      if (!p.car) {
        p.shadow.update(c.pos[0], c.pos[1], c.pos[2], c.yaw);
        this.yourFlag.position.set(...c.pos);
        this.yourFlag.rotation.set(-c.pitch, c.yaw, c.roll, 'YXZ');
        this.fast.value = Math.min(1, c.speed / 130);
      }
      p.heat += ((c.flame ? 1 : 0) - p.heat) * Math.min(1, dt * 9);
      p.burns.forEach((b, i) => {
        b.set(p.heat, t + i);
      });
      p.tracks.update(c.pos[0], c.pos[2], c.yaw, !c.air && !c.wet && c.speed > 4, dt);
      this.kick(p, c, dt);
    }
    this.dust.update(dt, tall);
  }

  /** The stacks smoke: one slow puff after another from each. */
  private breathe(dt: number, tall: number) {
    this.smokeOwed += dt * 0.9 * this.works.stacks.length;
    while (this.smokeOwed >= 1) {
      this.smokeOwed--;
      const from = this.works.stacks[Math.floor(Math.random() * this.works.stacks.length)];
      this.smoke.puff(from, new THREE.Vector3(-4, 9 + Math.random() * 3, 1.5), 15, 9);
    }
    this.smoke.update(dt, tall);
  }

  /** What a racer throws up this step: dust off its back, more in a slide or a landing; water. */
  private kick(p: Pack, c: Racer, dt: number) {
    const landed = p.wasAir && !c.air;
    p.wasAir = c.air;
    if (c.air) return;
    const slide = Math.min(1, Math.abs(Math.sin(c.yaw - c.heading)) * 3);
    const heavy = p.id === 'ox' ? 1.5 : 1;
    // A phone's smaller cloud is made of fewer puffs, so each still lives its whole life.
    const thick = this.dust.size / DUST.desk;
    p.owed +=
      thick * (dt * (c.speed / 130) * (30 + 22 * slide + (c.flame ? 10 : 0)) + (landed ? 12 : 0));
    const back = p.id === 'ox' ? 4 : 2.4;
    const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    const from = new THREE.Vector3();
    const go = new THREE.Vector3();
    while (p.owed >= 1) {
      p.owed--;
      const s = Math.random() < 0.5 ? -1 : 1;
      const x = s * (p.id === 'you' ? 1 : 1.5) * (0.7 + 0.5 * Math.random());
      // Spread along the way it came this step, so the trail never breaks into beads.
      const lag = back + Math.random() * c.speed * dt;
      from.set(c.pos[0] - fx * lag + fz * x, 0, c.pos[2] - fz * lag - fx * x);
      from.y = MARS_GROUND + rallyFloor(from.x, from.z) + 1.3;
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
}
