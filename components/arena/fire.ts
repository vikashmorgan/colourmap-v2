/**
 * Fire for the arena (asked 2026-12-18: "more realistic fire"): flames as many small glowing
 * particles instead of a solid cone. Each one is born white-hot at its base, cools through yellow
 * and orange to deep red as it rises and wavers, swells then thins out, and the hottest are drawn
 * additively so overlapping flame glows. Spent flame leaves a little dark smoke drifting up.
 *
 * One flame cloud and one smoke cloud for the whole ring, each a single draw call, so braziers,
 * the mage's staff, fire bolts and fire-forged blades all share them (light enough for a phone).
 */

import * as THREE from 'three';

export interface FireOpts {
  /** Particle size at its fullest, metres. */
  size: number;
  /** Random spread of birth positions, metres. */
  spread: number;
  /** Upward speed at birth, m/s (buoyancy adds more). */
  rise: number;
  /** Seconds a flame lives. */
  life?: number;
  /** Extra velocity, m/s: a bolt's flames trail behind it. */
  vx?: number;
  vy?: number;
  vz?: number;
  /** Chance each flame leaves a puff of smoke when it dies. */
  smoke?: number;
}

const FLAME_VERT = `
  attribute float aLife;
  attribute float aSize;
  attribute float aSeed;
  uniform float uScale;
  varying float vLife;
  varying float vSeed;
  void main() {
    vLife = aLife;
    vSeed = aSeed;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // Swell quickly, then thin out toward the tip of the flame.
    float k = aLife;
    float grow = smoothstep(0.0, 0.18, k) * (1.0 - 0.75 * smoothstep(0.35, 1.0, k));
    gl_PointSize = aSize * grow * uScale / max(0.1, -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;

const FLAME_FRAG = `
  varying float vLife;
  varying float vSeed;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    // A soft blob, a little taller than wide, its edge broken up so it flickers.
    p.y *= 0.8;
    float r = length(p) * 2.0;
    float wob = 0.12 * sin(atan(p.y, p.x) * 5.0 + vSeed * 40.0 + vLife * 18.0);
    float a = 1.0 - smoothstep(0.35, 1.0, r + wob);
    if (a <= 0.0) discard;
    // White-hot → yellow → orange → deep red as it cools.
    vec3 hot = vec3(1.0, 0.96, 0.78);
    vec3 yel = vec3(1.0, 0.72, 0.22);
    vec3 org = vec3(0.95, 0.36, 0.06);
    vec3 red = vec3(0.45, 0.07, 0.02);
    float k = vLife;
    vec3 c = mix(hot, yel, smoothstep(0.0, 0.2, k));
    c = mix(c, org, smoothstep(0.2, 0.5, k));
    c = mix(c, red, smoothstep(0.5, 0.9, k));
    // The core of each blob is hotter than its rim.
    c = mix(c, hot, (1.0 - r) * 0.35 * (1.0 - k));
    float fade = 1.0 - smoothstep(0.65, 1.0, k);
    gl_FragColor = vec4(c * a * fade * 1.3, 1.0);
  }`;

const SMOKE_VERT = `
  attribute float aLife;
  attribute float aSize;
  uniform float uScale;
  varying float vLife;
  void main() {
    vLife = aLife;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (0.5 + aLife * 1.5) * uScale / max(0.1, -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;

const SMOKE_FRAG = `
  varying float vLife;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float a = (1.0 - smoothstep(0.2, 1.0, r)) * 0.22 * sin(3.14159 * vLife);
    if (a <= 0.003) discard;
    gl_FragColor = vec4(0.16, 0.12, 0.1, a);
  }`;

/** A cloud of particles: positions, velocities, age and size, reused round a ring buffer. */
class Cloud {
  readonly points: THREE.Points;
  readonly pos: Float32Array;
  readonly vel: Float32Array;
  readonly age: Float32Array;
  readonly life: Float32Array;
  readonly lifeK: THREE.BufferAttribute;
  readonly size: THREE.BufferAttribute;
  readonly seed: THREE.BufferAttribute;
  readonly smoke: Float32Array;
  /** Where each particle was when it died, for the smoke it leaves. */
  readonly diedAt: Float32Array;
  next = 0;
  constructor(
    readonly n: number,
    material: THREE.ShaderMaterial,
  ) {
    this.pos = new Float32Array(n * 3).fill(-99);
    this.vel = new Float32Array(n * 3);
    this.age = new Float32Array(n).fill(1);
    this.life = new Float32Array(n).fill(1);
    this.smoke = new Float32Array(n);
    this.diedAt = new Float32Array(n * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.lifeK = new THREE.BufferAttribute(new Float32Array(n).fill(1), 1);
    this.size = new THREE.BufferAttribute(new Float32Array(n), 1);
    this.seed = new THREE.BufferAttribute(new Float32Array(n), 1);
    geo.setAttribute('aLife', this.lifeK);
    geo.setAttribute('aSize', this.size);
    geo.setAttribute('aSeed', this.seed);
    this.points = new THREE.Points(geo, material);
    this.points.frustumCulled = false;
  }
  spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    smoke = 0,
  ) {
    const i = this.next;
    this.next = (this.next + 1) % this.n;
    this.pos.set([x, y, z], i * 3);
    this.vel.set([vx, vy, vz], i * 3);
    this.age[i] = 0;
    this.life[i] = life;
    this.smoke[i] = smoke;
    this.size.setX(i, size);
    this.seed.setX(i, Math.random());
    this.lifeK.setX(i, 0);
  }
  /** Moves every live particle on; returns the ones that just died, as indices. */
  step(dt: number, buoyancy: number, t: number, dead: number[]) {
    for (let i = 0; i < this.n; i++) {
      const k = this.age[i] / this.life[i];
      if (k >= 1) continue;
      this.age[i] += dt;
      const j = i * 3;
      // Hot air rises faster and faster, and wavers side to side.
      this.vel[j + 1] += buoyancy * dt;
      const s = this.seed.getX(i) * 6.28;
      this.vel[j] += Math.sin(t * 9 + s) * 1.6 * dt;
      this.vel[j + 2] += Math.cos(t * 7.3 + s * 1.7) * 1.6 * dt;
      const drag = Math.exp(-dt * 2.2);
      this.vel[j] *= drag;
      this.vel[j + 2] *= drag;
      this.pos[j] += this.vel[j] * dt;
      this.pos[j + 1] += this.vel[j + 1] * dt;
      this.pos[j + 2] += this.vel[j + 2] * dt;
      const nk = this.age[i] / this.life[i];
      this.lifeK.setX(i, Math.min(1, nk));
      if (nk >= 1) {
        this.diedAt.set([this.pos[j], this.pos[j + 1], this.pos[j + 2]], j);
        this.pos[j + 1] = -99;
        dead.push(i);
      }
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.lifeK.needsUpdate = true;
    this.size.needsUpdate = true;
    this.seed.needsUpdate = true;
  }
  get live() {
    let c = 0;
    for (let i = 0; i < this.n; i++) if (this.age[i] < this.life[i]) c++;
    return c;
  }
}

export class Fire {
  readonly group = new THREE.Group();
  private flames: Cloud;
  private smokes: Cloud;
  private uniforms = { uScale: { value: 400 } };
  private t = 0;
  private dead: number[] = [];

  constructor(flames = 900, smoke = 260) {
    this.flames = new Cloud(
      flames,
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: FLAME_VERT,
        fragmentShader: FLAME_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.smokes = new Cloud(
      smoke,
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: SMOKE_VERT,
        fragmentShader: SMOKE_FRAG,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.smokes.points.renderOrder = 2;
    this.flames.points.renderOrder = 3;
    this.group.add(this.smokes.points, this.flames.points);
  }

  /** Points are sized in metres: tell the shader how many pixels a metre is at 1 m away. */
  setView(heightPx: number, fovDeg: number) {
    this.uniforms.uScale.value = (heightPx * 0.5) / Math.tan((fovDeg * Math.PI) / 360);
  }

  /** Lets `count` flames go at a point. */
  emit(x: number, y: number, z: number, count: number, o: FireOpts) {
    for (let k = 0; k < count; k++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * o.spread;
      this.flames.spawn(
        x + Math.cos(a) * r,
        y + (Math.random() - 0.5) * o.spread * 0.4,
        z + Math.sin(a) * r,
        (o.vx ?? 0) + (Math.random() - 0.5) * 0.3,
        (o.vy ?? 0) + o.rise * (0.6 + Math.random() * 0.8),
        (o.vz ?? 0) + (Math.random() - 0.5) * 0.3,
        (o.life ?? 0.7) * (0.6 + Math.random() * 0.7),
        o.size * (0.6 + Math.random() * 0.7),
        o.smoke ?? 0,
      );
    }
  }

  /** Fractional emission: `rate` flames a second, carried over between frames. */
  private carry = new Map<string, number>();
  stream(key: string, x: number, y: number, z: number, rate: number, dt: number, o: FireOpts) {
    const c = (this.carry.get(key) ?? Math.random()) + rate * dt;
    const n = Math.floor(c);
    this.carry.set(key, c - n);
    if (n > 0) this.emit(x, y, z, n, o);
  }

  update(dt: number) {
    this.t += dt;
    this.dead.length = 0;
    this.flames.step(dt, 2.4, this.t, this.dead);
    // Some spent flame turns to smoke where it died.
    for (const i of this.dead) {
      if (Math.random() >= this.flames.smoke[i]) continue;
      const j = i * 3;
      this.smokes.spawn(
        this.flames.diedAt[j],
        this.flames.diedAt[j + 1],
        this.flames.diedAt[j + 2],
        0,
        0.5,
        0,
        1.8 + Math.random(),
        this.flames.size.getX(i) * 1.4,
      );
    }
    this.dead.length = 0;
    this.smokes.step(dt, 0.25, this.t, this.dead);
  }

  /** Flames burning now, for tests. */
  get live() {
    return this.flames.live;
  }

  dispose() {
    for (const c of [this.flames, this.smokes]) {
      c.points.geometry.dispose();
      (c.points.material as THREE.Material).dispose();
    }
  }
}
