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

/** Points kept per trail, how often one is laid (seconds), and a jump that starts it over. Long,
 * about five seconds of flight, so the dogfight writes calligraphy in the sky (asked 2026-12-21:
 * "longer trace behind ships more faded as it gets longer but still leaving trace"). */
export const TRAIL_POINTS = 120;
export const TRAIL_STEP = 1 / 24;
export const TRAIL_JUMP = 60;
/** Within this distance of the camera a trail fades away (and is gone at half of it). */
export const TRAIL_NEAR = 70;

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

/** How bright a trail is along its length (0 at the ship, 1 at the far end): bright at the ship,
 * falling fast, then a faint ink line that lingers to the very end. */
export const trailFade = (u: number) => 0.85 * (1 - u) ** 2.4 + 0.15 * (1 - u) ** 0.5;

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
    // Burning guns, towers and wrecks leave a thin line of puffs every step.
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

  update(you: Pick<Craft, 'alive' | 'speed' | 'yaw' | 'pitch' | 'pos'>, dt: number) {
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

/* ── Explosions ────────────────────────────────────────────── */

/*
 * Real explosions (asked 2026-12-21: "the explosion … needs to be a real explosion. That looks
 * cool"): a white-hot flash, a cluster of lumpy fireballs that swell and cool from yellow through
 * orange to deep red, a ring of light racing out, sparks flung far, and dark smoke that lingers
 * and drifts. Every puff is one camera-facing quad in one of two instanced draws (glow, smoke).
 */

/** Most glowing puffs and smoke puffs alive at once; the oldest give way. */
export const GLOW_MAX = 700;
export const SMOKE_MAX = 260;

type PuffKind = 'flash' | 'fire' | 'ring' | 'spark' | 'smoke';

interface BlastPuff {
  kind: PuffKind;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  from: number;
  to: number;
  seed: number;
}

const HOT = new THREE.Color(1, 0.96, 0.82);
const YELLOW = new THREE.Color(1, 0.55, 0.12);
const ORANGE = new THREE.Color(0.95, 0.2, 0.025);
const DEEP = new THREE.Color(0.35, 0.03, 0.01);
const SOOT = new THREE.Color(0.05, 0.04, 0.035);

/** A fireball's colour as it cools (0 = just lit, 1 = out). */
export function fireColour(t: number, out = new THREE.Color()): THREE.Color {
  if (t < 0.08) return out.copy(HOT).lerp(YELLOW, t / 0.08);
  if (t < 0.3) return out.copy(YELLOW).lerp(ORANGE, (t - 0.08) / 0.22);
  return out.copy(ORANGE).lerp(DEEP, Math.min(1, (t - 0.3) / 0.5));
}

const PUFF_VERT = /* glsl */ `
attribute vec3 iPos;
attribute float iSize;
attribute vec3 iColor;
attribute float iAlpha;
attribute float iShape;
attribute float iSeed;
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
varying float vShape;
varying float vSeed;
void main() {
  vUv = uv - 0.5;
  vColor = iColor;
  vAlpha = iAlpha;
  vShape = iShape;
  vSeed = iSeed;
  vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
  mv.xy += position.xy * iSize;
  gl_Position = projectionMatrix * mv;
}`;

const PUFF_FRAG = /* glsl */ `
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
varying float vShape;
varying float vSeed;
void main() {
  float r = length(vUv) * 2.0;
  float a;
  if (vShape > 0.5) {
    // A ring of light: a thin bright band near the edge.
    float d = (r - 0.82) / 0.07;
    a = exp(-d * d);
  } else {
    // A lumpy ball: its edge wobbles by angle, so no two puffs are round discs.
    float ang = atan(vUv.y, vUv.x);
    float wob = 0.06 * sin(ang * 3.0 + vSeed * 6.283) + 0.03 * sin(ang * 7.0 - vSeed * 17.0);
    a = 1.0 - smoothstep(0.0, 1.0, r + wob * r);
    a *= a;
  }
  a *= vAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vColor, a);
  #include <colorspace_fragment>
}`;

function puffDraw(max: number, blending: THREE.Blending) {
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  geo.index = quad.index;
  geo.setAttribute('position', quad.getAttribute('position'));
  geo.setAttribute('uv', quad.getAttribute('uv'));
  const attr = (n: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n);
    a.setUsage(THREE.DynamicDrawUsage);
    return a;
  };
  const attrs = {
    iPos: attr(3),
    iSize: attr(1),
    iColor: attr(3),
    iAlpha: attr(1),
    iShape: attr(1),
    iSeed: attr(1),
  };
  for (const [k, a] of Object.entries(attrs)) geo.setAttribute(k, a);
  geo.instanceCount = 0;
  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      vertexShader: PUFF_VERT,
      fragmentShader: PUFF_FRAG,
      transparent: true,
      depthWrite: false,
      blending,
      toneMapped: false,
    }),
  );
  mesh.frustumCulled = false;
  return { mesh, geo, attrs };
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
function randomDir(out = new THREE.Vector3()) {
  const u = rand(-1, 1);
  const th = rand(0, Math.PI * 2);
  const r = Math.sqrt(1 - u * u);
  return out.set(r * Math.cos(th), u, r * Math.sin(th));
}

export class Blasts {
  readonly group = new THREE.Group();
  private glow = puffDraw(GLOW_MAX, THREE.AdditiveBlending);
  private soot = puffDraw(SMOKE_MAX, THREE.NormalBlending);
  private glowPuffs: BlastPuff[] = [];
  private smokePuffs: BlastPuff[] = [];
  private tmp = new THREE.Color();

  constructor() {
    // Smoke first, glow over it.
    this.soot.mesh.renderOrder = 1;
    this.glow.mesh.renderOrder = 2;
    this.group.add(this.soot.mesh, this.glow.mesh);
  }

  /** Puts every explosion out (a new battle). */
  clear() {
    this.glowPuffs.length = 0;
    this.smokePuffs.length = 0;
    this.glow.geo.instanceCount = 0;
    this.soot.geo.instanceCount = 0;
  }

  /** Puffs alive now: glowing ones and smoke. */
  get counts() {
    return { glow: this.glowPuffs.length, smoke: this.smokePuffs.length };
  }

  /** One explosion `size` metres across, burning for about `life` seconds. */
  burst(at: Vec3, size: number, life: number) {
    const p = new THREE.Vector3(...at);
    const add = (
      kind: PuffKind,
      pos: THREE.Vector3,
      vel: THREE.Vector3,
      l: number,
      from: number,
      to: number,
    ) => {
      const list = kind === 'smoke' ? this.smokePuffs : this.glowPuffs;
      const max = kind === 'smoke' ? SMOKE_MAX : GLOW_MAX;
      if (list.length >= max) list.shift();
      list.push({ kind, pos, vel, age: 0, life: l, from, to, seed: Math.random() });
    };
    const zero = () => new THREE.Vector3();
    add('flash', p.clone(), zero(), life * 0.18, size * 0.7, size * 1.5);
    // Small booms stay light; big ones throw everything.
    const n = Math.round(Math.min(26, 6 + size / 5));
    for (let i = 0; i < n; i++) {
      const d = randomDir();
      const off = p.clone().addScaledVector(d, size * rand(0, 0.25));
      const vel = d.clone().multiplyScalar((size / life) * rand(0.25, 0.8));
      add('fire', off, vel, life * rand(0.6, 1), size * rand(0.35, 0.55), size * rand(0.9, 1.4));
    }
    if (size >= 12) {
      add('ring', p.clone(), zero(), life * 0.5, size * 0.2, size * 2.6);
      const sparks = Math.round(Math.min(40, size / 2));
      for (let i = 0; i < sparks; i++) {
        const vel = randomDir().multiplyScalar((size / life) * rand(1.2, 2.6));
        add('spark', p.clone(), vel, life * rand(0.4, 0.9), size * 0.05, size * 0.02);
      }
      const smoke = Math.round(Math.min(14, 2 + size / 10));
      for (let i = 0; i < smoke; i++) {
        const d = randomDir();
        const vel = d.clone().multiplyScalar((size / life) * rand(0.08, 0.25));
        const off = p.clone().addScaledVector(d, size * rand(0.1, 0.4));
        add('smoke', off, vel, life * rand(2.2, 3.4), size * 0.5, size * rand(1.3, 2));
      }
    }
  }

  update(dt: number) {
    this.step(this.glowPuffs, dt);
    this.step(this.smokePuffs, dt);
    this.write(this.glowPuffs, this.glow);
    this.write(this.smokePuffs, this.soot);
  }

  dispose() {
    for (const d of [this.glow, this.soot]) {
      d.geo.dispose();
      (d.mesh.material as THREE.Material).dispose();
    }
  }

  private step(list: BlastPuff[], dt: number) {
    let k = 0;
    for (const q of list) {
      q.age += dt;
      if (q.age >= q.life) continue;
      // Air-like drag: fast at first, then hanging in place.
      q.vel.multiplyScalar(Math.exp(-(q.kind === 'spark' ? 1.2 : 2.6) * dt));
      q.pos.addScaledVector(q.vel, dt);
      list[k++] = q;
    }
    list.length = k;
  }

  private write(list: BlastPuff[], d: ReturnType<typeof puffDraw>) {
    const { iPos, iSize, iColor, iAlpha, iShape, iSeed } = d.attrs;
    const c = this.tmp;
    list.forEach((q, i) => {
      const t = q.age / q.life;
      const ease = 1 - (1 - t) ** 2;
      let a = 1;
      if (q.kind === 'flash') {
        c.copy(HOT);
        a = 0.8 * (1 - t) ** 2;
      } else if (q.kind === 'fire') {
        fireColour(t, c);
        a = 0.7 * (1 - t) ** 1.2;
      } else if (q.kind === 'ring') {
        c.copy(ORANGE).lerp(YELLOW, 0.4);
        a = (1 - t) ** 2 * 0.9;
      } else if (q.kind === 'spark') {
        c.copy(YELLOW);
        a = 1 - t;
      } else {
        c.copy(SOOT);
        a = 0.8 * Math.sin(Math.PI * Math.min(1, t * 1.4)) * (1 - t);
      }
      iPos.setXYZ(i, q.pos.x, q.pos.y, q.pos.z);
      iSize.setX(i, q.from + (q.to - q.from) * ease);
      iColor.setXYZ(i, c.r, c.g, c.b);
      iAlpha.setX(i, a);
      iShape.setX(i, q.kind === 'ring' ? 1 : 0);
      iSeed.setX(i, q.seed);
    });
    for (const a of Object.values(d.attrs)) a.needsUpdate = true;
    d.geo.instanceCount = list.length;
  }
}
