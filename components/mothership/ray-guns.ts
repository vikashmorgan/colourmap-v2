/**
 * Your ray guns and what they do (docs/specs/drive-mothership.md, "Space crabs"): the two hand-held
 * guns, the beam and bolts, and the impacts. The look follows the ship ray guns he was shown
 * (2026-12-22): light rings at the gun only, closing into one clean laser. Asked 2026-12-30: no ring
 * where it lands, only "a few sparks … subtle, not too much", and the machine gun shoots thin lines of
 * light, not blasts (docs/specs/drive-combat.md). Everything is a pool made once.
 */

import * as THREE from 'three';
import { glowSprite, glowTexture } from '@/components/drive/vehicles';
import { AMBER } from '@/components/space/amber';
import { Blasts } from '@/components/space/effects';
import { SPARKS as FLIES, LASER } from '@/lib/art/combat';
import {
  type CrabEvent,
  type CrabKind,
  GUNS,
  type GunBolt,
  type GunId,
} from '@/lib/art/space-crabs';

const HOT = '#fff0d0';
const GOLD = '#ffb454';

const light = (c: THREE.ColorRepresentation, k: number) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(c).multiplyScalar(k),
    toneMapped: false,
  });

export interface GunView {
  group: THREE.Group;
  /** Where the light leaves the gun. */
  tip: THREE.Object3D;
  /** How big the light at its mouth is, next to that of the big ray gun. */
  mouth: number;
  /** heat 0..1 lights the coils; spin turns the machine gun's barrels. */
  update(heat: number, spin: number): void;
}

/** The gun, pointing along +z from the hand: chrome and dark metal with amber light inside. */
export function buildGun(id: GunId, env: THREE.Texture | null = null): GunView {
  const chrome = new THREE.MeshStandardMaterial({
    color: 0xa8a29a,
    metalness: 0.92,
    roughness: 0.24,
    envMap: env,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x26211d,
    metalness: 0.6,
    roughness: 0.45,
    envMap: env,
  });
  const coil = light(AMBER.edge, 1.2);
  const group = new THREE.Group();
  group.name = `gun-${id}`;
  const tip = new THREE.Object3D();
  const barrels = new THREE.Group();
  const rod = (r0: number, r1: number, len: number, z: number, m: THREE.Material) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 20), m);
    c.rotation.x = Math.PI / 2;
    c.position.z = z;
    return c;
  };
  const ring = (r: number, w: number, z: number, m: THREE.Material) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 28), m);
    t.position.z = z;
    return t;
  };
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 4, 10), dark);
  grip.position.set(0, -0.14, 0);
  grip.rotation.x = 0.3;
  group.add(grip);
  if (id === 'ray') {
    // A round chamber of light, three shrinking coils, a fine needle.
    const chamber = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), chrome);
    chamber.scale.z = 1.35;
    chamber.position.set(0, 0.06, 0.02);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), coil);
    core.position.set(0, 0.17, 0.02);
    group.add(chamber, core, barrels);
    barrels.position.y = 0.06;
    barrels.add(rod(0.08, 0.035, 0.78, 0.55, dark), rod(0.035, 0.02, 0.2, 1.02, chrome));
    [0.2, 0.155, 0.11].forEach((r, i) => {
      barrels.add(
        ring(r, 0.026, 0.38 + i * 0.2, chrome),
        ring(r * 0.78, 0.016, 0.38 + i * 0.2, coil),
      );
    });
    tip.position.set(0, 0.06, 1.14);
  } else {
    // A drum with six barrels round it, spinning.
    const drum = rod(0.17, 0.17, 0.42, 0.08, dark);
    drum.position.y = 0.06;
    group.add(drum, barrels);
    barrels.position.y = 0.06;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = rod(0.034, 0.034, 0.8, 0.66, chrome);
      b.position.x = Math.cos(a) * 0.1;
      b.position.y = Math.sin(a) * 0.1;
      barrels.add(b);
    }
    barrels.add(
      ring(0.15, 0.022, 0.34, coil),
      ring(0.14, 0.03, 0.74, dark),
      ring(0.14, 0.018, 1.02, coil),
    );
    const feed = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 8, 20, Math.PI), chrome);
    feed.position.set(0, 0.1, 0.06);
    group.add(feed);
    tip.position.set(0, 0.06, 1.1);
  }
  group.add(tip);
  const glow = glowSprite(GOLD, 0.5, 0.25);
  glow.position.set(0, 0.1, 0.4);
  group.add(glow);
  const cold = new THREE.Color(AMBER.body);
  const hot = new THREE.Color(HOT).multiplyScalar(2);
  return {
    group,
    tip,
    mouth: 1,
    update(heat, spin) {
      coil.color.copy(cold).lerp(hot, heat);
      glow.material.opacity = 0.2 + heat * 0.6;
      if (id === 'machine') barrels.rotation.z = spin;
    },
  };
}

/* ── Light in the air ──────────────────────────────────────── */

export const BEAMS = 3;
export const BEAM_LIFE = 0.26;
/** The big ray next to a plain one: how much wider, and how much longer it stays. */
export const BIG_BEAM = { wide: 3.2, stays: 1.7 };
export const MUZZLE_RINGS = 4;
export const BOLT_POOL = 24;
/** How long a laser of the machine gun is (m). */
export const LINE = 5;
export const IMPACTS = 16;
export const IMPACT_LIFE = 0.32;
export const SPARKS = 180;
export const SHARDS = 90;
export const SHARD_LIFE = 1.6;
export const SCARS = 12;
export const SCAR_LIFE = 2.6;

const additive = {
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  toneMapped: false,
} as const;

/** A beam's ribbon: white-hot in the middle, amber falling off softly to nothing at its edges. */
function beamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uFade: { value: 0 },
      uHot: { value: new THREE.Color(HOT) },
      uWarm: { value: new THREE.Color('#ff8a2a') },
    },
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vUv; uniform float uFade; uniform vec3 uHot; uniform vec3 uWarm;
      void main(){
        float d = abs(vUv.x - 0.5) * 2.0;
        float core = smoothstep(0.26 * uFade + 0.02, 0.0, d);
        float halo = pow(1.0 - d, 3.0);
        vec3 c = uHot * core * 2.2 + uWarm * halo * 1.1;
        gl_FragColor = vec4(c * uFade, 1.0);
      }`,
    side: THREE.DoubleSide,
    ...additive,
  });
}

interface Beam {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  rings: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>[];
  from: THREE.Vector3;
  to: THREE.Vector3;
  age: number;
  /** The big ray: how much wider it is, and how much longer it stays. */
  big: number;
}
const lifeOf = (b: Beam) => BEAM_LIFE * (b.big > 1 ? BIG_BEAM.stays : 1);
interface Impact {
  flash: THREE.Sprite;
  age: number;
  size: number;
}
interface Bit {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  age: number;
  life: number;
  size: number;
}

/** Turns a flat ribbon (lying along y) to run between two points and face the camera. */
export function faceRibbon(
  mesh: THREE.Object3D,
  a: THREE.Vector3,
  b: THREE.Vector3,
  width: number,
  eye: THREE.Vector3,
) {
  const y = b.clone().sub(a);
  const len = y.length() || 1;
  y.divideScalar(len);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const x = y.clone().cross(eye.clone().sub(mid));
  if (x.lengthSq() < 1e-8) x.set(1, 0, 0);
  x.normalize();
  const z = x.clone().cross(y);
  mesh.matrixAutoUpdate = false;
  mesh.matrix.makeBasis(x.multiplyScalar(width), y.multiplyScalar(len), z).setPosition(mid);
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class RayFx {
  readonly group = new THREE.Group();
  /** How big the light at the gun is (GunView.mouth). */
  mouth = 1;
  private beams: Beam[] = [];
  private nextBeam = 0;
  private bolts: THREE.InstancedMesh;
  private sheaths: THREE.InstancedMesh;
  private impacts: Impact[] = [];
  private nextImpact = 0;
  private sparks: Bit[] = [];
  private sparkMesh: THREE.InstancedMesh;
  private shards: Bit[] = [];
  private shardMesh: THREE.InstancedMesh;
  private scars: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; age: number }[] =
    [];
  private nextScar = 0;
  private blasts = new Blasts();
  private muzzle: THREE.Sprite;
  private muzzleLight = new THREE.PointLight(GOLD, 0, 16, 1.8);
  private hitLight = new THREE.PointLight(GOLD, 0, 18, 1.6);
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();

  /** `floor`: how high the ground is at a place, for what falls on it and burns into it. */
  constructor(private floor: (x: number, z: number) => number = () => 0) {
    this.group.name = 'ray-fx';
    for (let i = 0; i < BEAMS; i++) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), beamMaterial());
      mesh.frustumCulled = false;
      mesh.visible = false;
      const rings = Array.from({ length: MUZZLE_RINGS }, () => {
        const r = new THREE.Mesh(
          new THREE.TorusGeometry(1, 0.05, 6, 40),
          new THREE.MeshBasicMaterial({ color: GOLD, ...additive }),
        );
        r.visible = false;
        return r;
      });
      this.group.add(mesh, ...rings);
      this.beams.push({
        mesh,
        rings,
        from: new THREE.Vector3(),
        to: new THREE.Vector3(),
        age: 9,
        big: 1,
      });
    }
    // A white-hot thread, and a little warm light close round it.
    const thread = (wide: number, mat: THREE.Material) => {
      const m = new THREE.InstancedMesh(
        new THREE.CapsuleGeometry(wide, LINE, 2, 6),
        mat,
        BOLT_POOL,
      );
      m.frustumCulled = false;
      m.count = 0;
      this.group.add(m);
      return m;
    };
    this.bolts = thread(LASER.wide, light(HOT, 2.4));
    this.sheaths = thread(
      LASER.wide * 2.6,
      new THREE.MeshBasicMaterial({ color: '#ff7a24', opacity: 0.42, ...additive }),
    );
    for (let i = 0; i < IMPACTS; i++) {
      const flash = glowSprite(HOT, 1, 0);
      flash.visible = false;
      this.impacts.push({ flash, age: 9, size: 1 });
      this.group.add(flash);
    }
    this.sparkMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.018, 1, 0.018),
      new THREE.MeshBasicMaterial({ color: '#ffc060', ...additive }),
      SPARKS,
    );
    // A curved chip of shell, crab red.
    this.shardMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 6, 3, 0, Math.PI * 0.8, 0.4, 0.9),
      new THREE.MeshStandardMaterial({
        color: '#e0592a',
        roughness: 0.5,
        side: THREE.DoubleSide,
        emissive: '#ff5a18',
        emissiveIntensity: 0.35,
      }),
      SHARDS,
    );
    for (const m of [this.sparkMesh, this.shardMesh]) {
      m.count = 0;
      m.frustumCulled = false;
      this.group.add(m);
    }
    for (let i = 0; i < SCARS; i++) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: glowTexture(),
          color: '#ff5a18',
          opacity: 0,
          ...additive,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scars.push({ mesh, age: 99 });
      this.group.add(mesh);
    }
    this.muzzle = glowSprite(HOT, 1.4, 0);
    this.group.add(this.muzzle, this.muzzleLight, this.hitLight, this.blasts.group);
  }

  /** How many of each are in the air now. */
  get counts() {
    return {
      beams: this.beams.filter((b) => b.age < lifeOf(b)).length,
      impacts: this.impacts.filter((i) => i.age < IMPACT_LIFE).length,
      sparks: this.sparks.length,
      shards: this.shards.length,
    };
  }

  /** Shows what just happened; `tip` is where the light leaves the gun. */
  on(e: CrabEvent, tip: THREE.Vector3) {
    if (e.type === 'shot') this.shot(e.gun, tip, new THREE.Vector3(...e.to), e.big);
    else if (e.type === 'hit') {
      const at = new THREE.Vector3(...e.pos);
      this.impact(at, e.gun, e.big ? 1.5 : 1);
      if (e.big) this.fling(at, FLIES.broke, 7);
    } else if (e.type === 'wall') {
      const at = new THREE.Vector3(...e.pos);
      this.impact(at, e.gun, 0.6);
      if (at.y - this.floor(at.x, at.z) < 0.2) this.scar(at, e.gun === 'ray' ? 2.6 : 1);
    } else if (e.type === 'land') {
      const at = new THREE.Vector3(...e.pos);
      this.scar(at, e.kind === 'brute' ? 9 : 5.5);
      this.fling(at.setY(this.floor(at.x, at.z) + 0.3), 14, 7);
    } else if (e.type === 'pop') this.pop(new THREE.Vector3(...e.pos), e.kind);
  }

  /** What you gather by holding Fire glows at the mouth of the gun: 0 nothing, 1 ready, and it beats. */
  gather(tip: THREE.Vector3, k: number, t: number) {
    if (k <= 0) return;
    const beat = k < 1 ? 1 : 1 + 0.14 * Math.sin(t * 22);
    this.muzzle.position.copy(tip);
    this.muzzle.material.opacity = 0.35 + 0.6 * k;
    this.muzzle.scale.setScalar((0.35 + 1.15 * k * k) * beat * this.mouth);
    this.muzzleLight.position.copy(tip);
    this.muzzleLight.intensity = 16 * k * beat;
  }

  private shot(gun: GunId, from: THREE.Vector3, to: THREE.Vector3, big = false) {
    this.muzzle.position.copy(from);
    this.muzzle.material.opacity = 1;
    this.muzzle.scale.setScalar((big ? 3.6 : gun === 'ray' ? 2.2 : 1.2) * this.mouth);
    this.muzzleLight.position.copy(from);
    this.muzzleLight.intensity = big ? 48 : gun === 'ray' ? 26 : 12;
    if (gun !== 'ray') return;
    const b = this.beams[this.nextBeam++ % BEAMS];
    b.to.copy(to);
    b.age = 0;
    b.big = big ? BIG_BEAM.wide : 1;
    this.leave(b, from);
  }

  /** A fist lands: a few sparks off the plates, and no light of a gun. */
  blow(at: THREE.Vector3, hard: boolean) {
    this.fling(at, hard ? FLIES.broke : FLIES.hit, hard ? 7 : 5);
  }

  /** Keeps the light of a shot at the tip of a gun that moves on, so it never hangs behind. */
  pin(tip: THREE.Vector3) {
    this.muzzle.position.copy(tip);
    this.muzzleLight.position.copy(tip);
    for (const b of this.beams) if (b.age < BEAM_LIFE) this.leave(b, tip);
  }

  /** Starts a beam, and the rings round it, at a place. */
  private leave(b: Beam, from: THREE.Vector3) {
    b.from.copy(from);
    const dir = b.to.clone().sub(from).normalize();
    b.rings.forEach((r, i) => {
      r.position.copy(from).addScaledVector(dir, (0.2 + i * 0.35) * this.mouth);
      r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    });
  }

  private impact(at: THREE.Vector3, gun: GunId, k: number) {
    const i = this.impacts[this.nextImpact++ % IMPACTS];
    i.age = 0;
    i.size = (gun === 'ray' ? 0.8 : 0.4) * k;
    i.flash.position.copy(at);
    this.hitLight.position.copy(at).add(this.v.set(0, 0.8, 0));
    this.hitLight.intensity = Math.max(this.hitLight.intensity, (gun === 'ray' ? 14 : 5) * k);
    this.fling(at, gun === 'ray' ? FLIES.hit : FLIES.chip, gun === 'ray' ? 7 : 5);
  }

  private scar(at: THREE.Vector3, size: number) {
    const s = this.scars[this.nextScar++ % SCARS];
    s.age = 0;
    s.mesh.position.set(at.x, this.floor(at.x, at.z) + 0.06, at.z);
    s.mesh.scale.setScalar(size);
  }

  private fling(at: THREE.Vector3, n: number, speed: number) {
    for (let i = 0; i < n; i++) {
      if (this.sparks.length >= SPARKS) this.sparks.shift();
      const vel = new THREE.Vector3(rand(-1, 1), rand(-0.3, 1.2), rand(-1, 1));
      this.sparks.push({
        pos: at.clone(),
        vel: vel.normalize().multiplyScalar(speed * rand(0.4, 1.2)),
        spin: new THREE.Vector3(),
        age: 0,
        life: rand(0.25, 0.6),
        size: 1,
      });
    }
  }

  private pop(at: THREE.Vector3, kind: CrabKind) {
    const big = kind === 'brute';
    this.blasts.burst([at.x, at.y, at.z], big ? 3.2 : 1.5, big ? 0.7 : 0.42);
    this.impact(at, 'ray', big ? 2.6 : 1.8);
    this.fling(at, big ? FLIES.broke * 2 : FLIES.broke, big ? 12 : 9);
    this.scar(at, big ? 9 : 5);
    for (let i = 0; i < (big ? 34 : 16); i++) {
      if (this.shards.length >= SHARDS) this.shards.shift();
      const vel = new THREE.Vector3(rand(-1, 1), rand(0.2, 1.4), rand(-1, 1));
      this.shards.push({
        pos: at.clone().addScaledVector(vel, 0.4),
        vel: vel.multiplyScalar(rand(4, big ? 11 : 8)),
        spin: new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)),
        age: 0,
        life: SHARD_LIFE * rand(0.6, 1),
        size: rand(0.12, big ? 0.5 : 0.34),
      });
    }
  }

  update(dt: number, bolts: GunBolt[], eye: THREE.Vector3) {
    for (const b of this.beams) {
      b.age += dt;
      const u = Math.min(1, b.age / lifeOf(b));
      const on = u < 1;
      b.mesh.visible = on;
      if (on) {
        b.mesh.material.uniforms.uFade.value = (1 - u) ** 1.3;
        faceRibbon(b.mesh, b.from, b.to, 0.3 * b.big * (1 - u * 0.5), eye);
      }
      // Big by the gun, closing onto the beam further out, each a beat after the last.
      b.rings.forEach((r, i) => {
        const v = Math.min(1, Math.max(0, (b.age - i * 0.018) / BEAM_LIFE));
        r.visible = on && v > 0;
        r.scale.setScalar((0.24 - i * 0.05) * (0.5 + 0.7 * Math.sqrt(v)) * this.mouth);
        r.material.opacity = (1 - v) ** 1.5;
      });
    }
    this.placeBolts(bolts);
    for (const i of this.impacts) {
      i.age += dt;
      const u = Math.min(1, i.age / IMPACT_LIFE);
      i.flash.visible = u < 1;
      if (u >= 1) continue;
      i.flash.scale.setScalar(i.size * (0.8 + u));
      i.flash.material.opacity = (1 - u) ** 2;
    }
    this.moveSparks(dt);
    this.moveShards(dt);
    for (const s of this.scars) {
      s.age += dt;
      const u = Math.min(1, s.age / SCAR_LIFE);
      s.mesh.visible = u < 1;
      s.mesh.material.opacity = 0.8 * (1 - u) ** 2;
    }
    this.blasts.update(dt);
    this.muzzle.material.opacity *= Math.exp(-22 * dt);
    this.muzzleLight.intensity *= Math.exp(-18 * dt);
    this.hitLight.intensity *= Math.exp(-9 * dt);
  }

  private placeBolts(bolts: GunBolt[]) {
    const n = Math.min(BOLT_POOL, bolts.length);
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const b = bolts[i];
      this.q.setFromUnitVectors(up, this.v.set(...b.dir));
      this.m4.makeRotationFromQuaternion(this.q).setPosition(...b.pos);
      this.bolts.setMatrixAt(i, this.m4);
      this.sheaths.setMatrixAt(i, this.m4);
    }
    for (const m of [this.bolts, this.sheaths]) {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
    }
  }

  private fall(list: Bit[], dt: number, pull: number, bounce: number) {
    let k = 0;
    for (const b of list) {
      b.age += dt;
      if (b.age >= b.life) continue;
      b.vel.y -= pull * dt;
      b.pos.addScaledVector(b.vel, dt);
      const low = this.floor(b.pos.x, b.pos.z) + 0.05;
      if (b.pos.y < low && b.vel.y < 0) {
        b.pos.y = low;
        b.vel.set(b.vel.x * 0.6, -b.vel.y * bounce, b.vel.z * 0.6);
        b.spin.multiplyScalar(0.5);
      }
      list[k++] = b;
    }
    list.length = k;
  }

  private moveSparks(dt: number) {
    this.fall(this.sparks, dt, 16, 0.4);
    const up = new THREE.Vector3(0, 1, 0);
    const one = new THREE.Vector3();
    this.sparks.forEach((s, i) => {
      const left = 1 - s.age / s.life;
      const speed = s.vel.length();
      this.q.setFromUnitVectors(up, this.v.copy(s.vel).divideScalar(speed || 1));
      this.m4.compose(s.pos, this.q, one.set(left, 0.05 + speed * 0.03 * left, left));
      this.sparkMesh.setMatrixAt(i, this.m4);
    });
    this.sparkMesh.count = this.sparks.length;
    this.sparkMesh.instanceMatrix.needsUpdate = true;
  }

  private moveShards(dt: number) {
    this.fall(this.shards, dt, 18, 0.35);
    const e = new THREE.Euler();
    const one = new THREE.Vector3();
    this.shards.forEach((s, i) => {
      const left = Math.min(1, (1 - s.age / s.life) * 3);
      e.set(s.spin.x * s.age, s.spin.y * s.age, s.spin.z * s.age);
      this.m4.compose(s.pos, this.q.setFromEuler(e), one.setScalar(s.size * left));
      this.shardMesh.setMatrixAt(i, this.m4);
    });
    this.shardMesh.count = this.shards.length;
    this.shardMesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.blasts.dispose();
    this.bolts.dispose();
    this.sheaths.dispose();
    this.sparkMesh.dispose();
    this.shardMesh.dispose();
  }
}

/** Seconds between shots, for the gun's kick to ride on. */
export const kickOf = (gun: GunId, since: number) =>
  Math.max(0, 1 - since / Math.min(0.2, GUNS[gun].every * 1.6)) * (gun === 'ray' ? 1 : 0.35);
