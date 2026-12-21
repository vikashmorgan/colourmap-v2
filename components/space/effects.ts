/**
 * Space mode effects (docs/specs/drive-space.md, "Asked 2026-12-19 … improve again … for the
 * spaceships"): engine trails behind every fighter, smoke from badly hurt ones, pieces flying off
 * the ones that are downed, and speed streaks round you while you boost. All of them are pools
 * made once and moved each frame; none of them change the battle.
 */

import * as THREE from 'three';
import { glowTexture } from '@/components/drive/vehicles';
import {
  BOOST,
  CRUISE,
  type Craft,
  forwardOf,
  isSputnik,
  type Side,
  type Vec3,
} from '@/lib/art/space';

/* ── Engine trails ─────────────────────────────────────────── */

/** Points kept per trail, how often one is laid (seconds), and a jump that starts it over. */
export const TRAIL_POINTS = 28;
export const TRAIL_STEP = 1 / 30;
export const TRAIL_JUMP = 60;
/** Within this distance of the camera a trail fades away (and is gone at half of it). */
export const TRAIL_NEAR = 35;

/** Trail colours: warm for your side, orange-gold for the pirates, dim red for the Sputniks. */
export const TRAIL_COLOURS: Record<Side | 'sputnik', string> = {
  ember: '#ff7a3a',
  raider: '#ffb050',
  sputnik: '#c03020',
};

interface Trail {
  mesh: THREE.Mesh;
  points: THREE.Vector3[];
  since: number;
  colour: THREE.Color;
  width: number;
}

/** How bright a trail is along its length (0 at the ship, 1 at the far end). */
export const trailFade = (u: number) => (1 - u) ** 1.6;

/** A thin fading ribbon behind every fighter, turned to face the camera. */
export class Trails {
  readonly group = new THREE.Group();
  private trails = new Map<number, Trail>();
  private material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  private make(c: Craft): Trail {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(TRAIL_POINTS * 6), 3).setUsage(
        THREE.DynamicDrawUsage,
      ),
    );
    geo.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(TRAIL_POINTS * 6), 3).setUsage(
        THREE.DynamicDrawUsage,
      ),
    );
    const index: number[] = [];
    for (let i = 0; i < TRAIL_POINTS - 1; i++) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(index);
    const mesh = new THREE.Mesh(geo, this.material);
    mesh.frustumCulled = false;
    this.group.add(mesh);
    const key = isSputnik(c.kind) ? 'sputnik' : c.side;
    return {
      mesh,
      points: [],
      since: TRAIL_STEP,
      colour: new THREE.Color(TRAIL_COLOURS[key]),
      width: c.kind === 'sputnik' ? 0.2 : c.kind === 'bigsputnik' ? 0.5 : 0.35,
    };
  }

  /** The trail of one craft (made on first use). */
  trailOf(c: Craft): Trail {
    let t = this.trails.get(c.id);
    if (!t) {
      t = this.make(c);
      this.trails.set(c.id, t);
    }
    return t;
  }

  /** How many points a craft's trail holds now. */
  length(id: number): number {
    return this.trails.get(id)?.points.length ?? 0;
  }

  update(crafts: Craft[], cam: THREE.Vector3, dt: number) {
    const side = new THREE.Vector3();
    const along = new THREE.Vector3();
    const toCam = new THREE.Vector3();
    for (const c of crafts) {
      const t = this.trailOf(c);
      if (!c.alive) {
        t.points.length = 0;
        t.mesh.visible = false;
        continue;
      }
      // Laid from the tail, a little behind the middle of the ship.
      const f = forwardOf(c.yaw, c.pitch);
      const tail = new THREE.Vector3(c.pos[0] - f[0] * 3, c.pos[1] - f[1] * 3, c.pos[2] - f[2] * 3);
      if (t.points.length && t.points[0].distanceTo(tail) > TRAIL_JUMP) t.points.length = 0;
      t.since += dt;
      if (t.since >= TRAIL_STEP || !t.points.length) {
        t.since = 0;
        t.points.unshift(tail);
        if (t.points.length > TRAIL_POINTS) t.points.length = TRAIL_POINTS;
      } else {
        t.points[0].copy(tail);
      }
      const n = t.points.length;
      t.mesh.visible = n > 1;
      if (n < 2) continue;
      const pos = t.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      const col = t.mesh.geometry.getAttribute('color') as THREE.BufferAttribute;
      // Far trails stay a few pixels wide so the dogfight reads on a phone.
      const w = Math.max(t.width, t.points[0].distanceTo(cam) * 0.003);
      for (let i = 0; i < TRAIL_POINTS; i++) {
        const k = Math.min(i, n - 1);
        const p = t.points[k];
        const q = t.points[Math.min(k + 1, n - 1)];
        const r = t.points[Math.max(k - 1, 0)];
        along.subVectors(r, q);
        toCam.subVectors(cam, p);
        side.crossVectors(along, toCam);
        if (side.lengthSq() < 1e-9) side.set(1, 0, 0);
        side.normalize();
        const u = k / (TRAIL_POINTS - 1);
        const half = w * (1 - u * 0.6);
        pos.setXYZ(i * 2, p.x + side.x * half, p.y + side.y * half, p.z + side.z * half);
        pos.setXYZ(i * 2 + 1, p.x - side.x * half, p.y - side.y * half, p.z - side.z * half);
        // Close to the camera a ribbon would fill the screen: it fades out there.
        const near = Math.max(0, Math.min(1, (p.distanceTo(cam) - TRAIL_NEAR) / TRAIL_NEAR));
        const a = i < n ? trailFade(u) * 0.8 * near : 0;
        col.setXYZ(i * 2, t.colour.r * a, t.colour.g * a, t.colour.b * a);
        col.setXYZ(i * 2 + 1, t.colour.r * a, t.colour.g * a, t.colour.b * a);
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
    }
  }

  /** Clears every trail (a new battle). */
  clear() {
    for (const t of this.trails.values()) {
      t.points.length = 0;
      t.mesh.visible = false;
    }
  }

  dispose() {
    for (const t of this.trails.values()) t.mesh.geometry.dispose();
    this.material.dispose();
  }
}

/* ── Smoke ─────────────────────────────────────────────────── */

/** A fighter smokes once its hull is under this share. */
export const SMOKE_BELOW = 0.4;
export const SMOKE_EVERY = 0.07;
export const SMOKE_LIFE = 1.4;
const SMOKE_POOL = 90;

export const smoking = (c: Craft) => c.alive && c.hp / c.maxHp < SMOKE_BELOW;

interface Puff {
  sprite: THREE.Sprite;
  age: number;
}

/** Dark puffs left behind by badly hurt fighters. */
export class Smoke {
  readonly group = new THREE.Group();
  private puffs: Puff[] = [];
  private next = 0;
  private since = new Map<number, number>();
  private extraSince = 0;

  constructor() {
    for (let i = 0; i < SMOKE_POOL; i++) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTexture(),
          color: '#4a3e34',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      sprite.visible = false;
      this.group.add(sprite);
      this.puffs.push({ sprite, age: SMOKE_LIFE });
    }
  }

  /** Puffs in the air now. */
  get live(): number {
    return this.puffs.filter((p) => p.age < SMOKE_LIFE).length;
  }

  private puff(at: Vec3) {
    const p = this.puffs[this.next];
    this.next = (this.next + 1) % this.puffs.length;
    p.age = 0;
    p.sprite.position.set(at[0], at[1], at[2]);
    p.sprite.visible = true;
  }

  update(crafts: Craft[], dt: number, extra: Vec3[] = []) {
    // Missiles leave a thin line of puffs every step.
    this.extraSince += dt;
    if (this.extraSince >= SMOKE_EVERY) {
      this.extraSince = 0;
      for (const at of extra) this.puff(at);
    }
    for (const c of crafts) {
      if (!smoking(c)) continue;
      const s = (this.since.get(c.id) ?? SMOKE_EVERY) + dt;
      if (s >= SMOKE_EVERY) {
        const f = forwardOf(c.yaw, c.pitch);
        this.puff([c.pos[0] - f[0] * 2.5, c.pos[1] - f[1] * 2.5, c.pos[2] - f[2] * 2.5]);
        this.since.set(c.id, 0);
      } else this.since.set(c.id, s);
    }
    for (const p of this.puffs) {
      if (p.age >= SMOKE_LIFE) continue;
      p.age += dt;
      const u = Math.min(1, p.age / SMOKE_LIFE);
      const size = 1.5 + 5 * u;
      p.sprite.scale.set(size, size, 1);
      (p.sprite.material as THREE.SpriteMaterial).opacity = (1 - u) * 0.55;
      p.sprite.visible = u < 1;
    }
  }

  clear() {
    for (const p of this.puffs) {
      p.age = SMOKE_LIFE;
      p.sprite.visible = false;
    }
  }

  dispose() {
    for (const p of this.puffs) p.sprite.material.dispose();
  }
}

/* ── Debris ────────────────────────────────────────────────── */

export const DEBRIS_POOL = 96;
export const DEBRIS_LIFE = 1.8;

interface Chunk {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  rot: THREE.Euler;
  size: number;
  age: number;
}

/** Dark metal pieces thrown out of a downed fighter (or a mothership). */
export class Debris {
  readonly mesh: THREE.InstancedMesh;
  private chunks: Chunk[] = [];
  private next = 0;
  private seed = 1;

  constructor(env: THREE.Texture | null) {
    this.mesh = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.5, 0),
      new THREE.MeshStandardMaterial({
        color: 0x5a5650,
        metalness: 0.8,
        roughness: 0.45,
        envMap: env,
      }),
      DEBRIS_POOL,
    );
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    for (let i = 0; i < DEBRIS_POOL; i++) {
      this.chunks.push({
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        spin: new THREE.Vector3(),
        rot: new THREE.Euler(),
        size: 1,
        age: DEBRIS_LIFE,
      });
    }
  }

  private rand() {
    // A small fixed sequence: the same pieces every run, no Math.random.
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  /** Pieces in the air now. */
  get live(): number {
    return this.chunks.filter((c) => c.age < DEBRIS_LIFE).length;
  }

  /** Throws n pieces out of a point, sized for a fighter (1) or a mothership (bigger). */
  burst(at: Vec3, n: number, size = 1) {
    for (let i = 0; i < n; i++) {
      const c = this.chunks[this.next];
      this.next = (this.next + 1) % this.chunks.length;
      const dir = new THREE.Vector3(
        this.rand() - 0.5,
        this.rand() - 0.5,
        this.rand() - 0.5,
      ).normalize();
      c.pos.set(at[0], at[1], at[2]);
      c.vel.copy(dir).multiplyScalar((14 + this.rand() * 28) * Math.sqrt(size));
      c.spin.set(this.rand() * 8 - 4, this.rand() * 8 - 4, this.rand() * 8 - 4);
      c.rot.set(0, 0, 0);
      c.size = size * (0.6 + this.rand() * 1.2);
      c.age = 0;
    }
  }

  update(dt: number) {
    const o = new THREE.Object3D();
    let n = 0;
    for (const c of this.chunks) {
      if (c.age >= DEBRIS_LIFE) continue;
      c.age += dt;
      if (c.age >= DEBRIS_LIFE) continue;
      c.pos.addScaledVector(c.vel, dt);
      c.vel.multiplyScalar(Math.exp(-dt * 0.6));
      c.rot.x += c.spin.x * dt;
      c.rot.y += c.spin.y * dt;
      c.rot.z += c.spin.z * dt;
      const u = c.age / DEBRIS_LIFE;
      o.position.copy(c.pos);
      o.rotation.copy(c.rot);
      o.scale.setScalar(c.size * (u > 0.7 ? (1 - u) / 0.3 : 1));
      o.updateMatrix();
      this.mesh.setMatrixAt(n++, o.matrix);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear() {
    for (const c of this.chunks) c.age = DEBRIS_LIFE;
    this.mesh.count = 0;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

/* ── Speed streaks ─────────────────────────────────────────── */

export const STREAKS = 40;
const STREAK_SPAN = 90;

/** How strong the streaks are at a speed: none at cruise, full at boost and above. */
export const streakStrength = (speed: number) =>
  Math.max(0, Math.min(1, (speed - CRUISE - 8) / (BOOST - CRUISE - 8)));

/** Thin warm lines rushing past you while you boost. */
export class Streaks {
  readonly mesh: THREE.InstancedMesh;
  private spots: { x: number; y: number; a: number }[] = [];

  constructor() {
    this.mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.035, 0.035, 5),
      new THREE.MeshBasicMaterial({
        color: '#ffd8a8',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      STREAKS,
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    for (let i = 0; i < STREAKS; i++) {
      const ang = i * 2.399;
      const r = 4 + ((i * 7) % 11);
      this.spots.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r, a: (i * 37) % STREAK_SPAN });
    }
  }

  update(you: Craft, dt: number) {
    const k = you.alive ? streakStrength(you.speed) : 0;
    const m = this.mesh.material as THREE.MeshBasicMaterial;
    m.opacity = k * 0.45;
    this.mesh.visible = k > 0.01;
    if (!this.mesh.visible) return;
    const f = new THREE.Vector3(...forwardOf(you.yaw, you.pitch));
    const right = new THREE.Vector3(-Math.cos(you.yaw), 0, Math.sin(you.yaw));
    const up = new THREE.Vector3().crossVectors(right, f).normalize();
    const p = new THREE.Vector3(...you.pos);
    const o = new THREE.Object3D();
    this.spots.forEach((s, i) => {
      s.a -= you.speed * dt;
      if (s.a < -20) s.a += STREAK_SPAN;
      o.position
        .copy(p)
        .addScaledVector(f, s.a)
        .addScaledVector(right, s.x)
        .addScaledVector(up, s.y);
      o.lookAt(o.position.clone().add(f));
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
