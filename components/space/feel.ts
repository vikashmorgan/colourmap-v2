/**
 * Space mode feel (docs/specs/drive-space.md, "Round 8"): the dust that streams past you, the
 * sound-barrier ring on boost, the ice and lightning of the stasis gun, the arcs of a chain shock,
 * and the colour of every kind of bolt.
 */

import * as THREE from 'three';
import type { Bolt, Craft, Vec3 } from '@/lib/art/space';

/* ── Bolt colours ──────────────────────────────────────────── */

/** The bolt pools, each one colour (asked: "the pirates have like those green rays or the red
 * rays, the rebels have like that orange yellow glow … maybe the pirates also have electricity"). */
export type BoltPool = 'warm' | 'twin' | 'stasis' | 'green' | 'red' | 'shock';
export const BOLT_POOLS: BoltPool[] = ['warm', 'twin', 'stasis', 'green', 'red', 'shock'];
export const BOLT_COLOURS: Record<BoltPool, string> = {
  warm: '#ffb070',
  twin: '#ffd27a',
  stasis: '#fff0c8',
  green: '#5cff7a',
  red: '#ff3a20',
  shock: '#c8b4ff',
};

/** Which pool draws a bolt (your rays are drawn whole in rays.ts, not here). */
export function boltPool(b: Pick<Bolt, 'look' | 'side'>): BoltPool {
  switch (b.look) {
    case 'twin':
      return 'twin';
    case 'stasis':
      return 'stasis';
    case 'green':
      return 'green';
    case 'red':
      return 'red';
    case 'shock':
      return 'shock';
    case 'lasers':
    case 'spread':
      return 'warm';
    default:
      return b.side === 'ember' ? 'warm' : 'red';
  }
}

/** How big a bolt is drawn: mothership bolts large, stasis pulses fat, spread pellets small. */
export function boltSize(b: Pick<Bolt, 'look' | 'heavy'>): number {
  if (b.heavy) return 4;
  if (b.look === 'spread') return 0.6;
  if (b.look === 'stasis') return 2.2;
  if (b.look === 'shock') return 1.6;
  return 1;
}

/* ── Space dust ────────────────────────────────────────────── */

export const DUST = 500;
/** The box round the camera the dust lives in (it wraps round as you fly). */
export const DUST_BOX = 160;

/** Wraps a coordinate into the box round a centre. */
export const wrapInto = (v: number, centre: number, size = DUST_BOX) =>
  centre + ((((v - centre + size / 2) % size) + size) % size) - size / 2;

/** Small specks that stream past you and stretch into lines with speed. */
export class Dust {
  readonly lines: THREE.LineSegments;
  private points: Float32Array;

  constructor(seed = 5) {
    this.points = new Float32Array(DUST * 3);
    let s = seed;
    const r = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < DUST * 3; i++) this.points[i] = (r() - 0.5) * DUST_BOX;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 6), 3));
    this.lines = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({
        color: new THREE.Color('#ffe8c8'),
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    this.lines.frustumCulled = false;
  }

  /** Streams the dust round the camera; each speck is a line along your flight (`speedN` 0..1). */
  update(cam: THREE.Vector3, you: Pick<Craft, 'alive' | 'speed'>, forward: Vec3, speedN: number) {
    const pos = this.lines.geometry.getAttribute('position') as THREE.BufferAttribute;
    const a = pos.array as Float32Array;
    // A speck's tail: back along your flight, longer the faster you go.
    const tail = you.alive ? 0.03 * you.speed * (0.4 + 1.6 * speedN ** 2) : 0.5;
    const c = [cam.x, cam.y, cam.z];
    for (let i = 0; i < DUST; i++) {
      for (let k = 0; k < 3; k++) {
        const v = wrapInto(this.points[i * 3 + k], c[k]);
        this.points[i * 3 + k] = v;
        a[i * 6 + k] = v;
        a[i * 6 + 3 + k] = v - forward[k] * tail;
      }
    }
    pos.needsUpdate = true;
    (this.lines.material as THREE.LineBasicMaterial).opacity = you.alive
      ? 0.3 + 0.35 * speedN
      : 0.2;
  }
}

/* ── Sound barrier ─────────────────────────────────────────── */

export const SONIC_LIFE = 0.9;
/** The boost rings: how many shock rings burst out behind you, and the gap between them (s). */
export const SONIC_RINGS = 3;
export const SONIC_GAP = 0.09;

/**
 * The boost rings (asked 2026-12-21: "boost rings better design for impulse feeling"): as you
 * punch through the sound barrier, three thin shock rings burst out round your ship one after
 * another, pale gold then amber, each sliding back along your hull as it widens, so you feel
 * yourself leave them behind. No filled cone: from behind it read as a grey disc over your ship.
 */
export class SonicBoom {
  readonly group = new THREE.Group();
  private rings: THREE.Mesh[] = [];
  age = SONIC_LIFE;

  constructor() {
    const colours = ['#ffc890', '#ffa050', '#ff7a30'];
    for (let k = 0; k < SONIC_RINGS; k++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(5, 0.07 + k * 0.02, 6, 96),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(colours[k % colours.length]),
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          toneMapped: false,
        }),
      );
      ring.userData.ring = k;
      this.rings.push(ring);
      this.group.add(ring);
    }
    this.group.visible = false;
  }

  trigger() {
    this.age = 0;
    this.group.visible = true;
  }

  /** Follows your ship (`at`, facing `quat`) while it plays. */
  update(dt: number, at: THREE.Vector3, quat: THREE.Quaternion) {
    if (this.age >= SONIC_LIFE) {
      this.group.visible = false;
      return;
    }
    this.age += dt;
    this.group.position.copy(at);
    this.group.quaternion.copy(quat);
    const span = SONIC_LIFE - SONIC_GAP * (SONIC_RINGS - 1);
    this.rings.forEach((ring, k) => {
      const u = Math.max(0, Math.min(1, (this.age - k * SONIC_GAP) / span));
      const grow = 1 + (1 - (1 - u) ** 3) * (1.6 + k * 0.6);
      ring.scale.set(grow, grow, 1);
      // Slid back along your hull as it opens: left behind at speed.
      ring.position.z = 3 - u * (6 + k * 2);
      (ring.material as THREE.MeshBasicMaterial).opacity = u > 0 ? 0.8 * (1 - u) ** 1.2 : 0;
    });
  }
}

/* ── Stasis: ice and lightning ─────────────────────────────── */

const STUN_POOL = 16;

/** Points of a jagged bolt of lightning between two points (as line-segment pairs). */
export function jagged(
  a: Vec3,
  b: Vec3,
  steps: number,
  amp: number,
  r: () => number,
  taper = false,
): number[] {
  const out: number[] = [];
  let prev: Vec3 = a;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    // Tapered: tight at the start (your nose, close to the camera), wild out where it strikes.
    const off = i === steps ? 0 : taper ? amp * t * t : amp;
    const p: Vec3 = [
      a[0] + (b[0] - a[0]) * t + (r() - 0.5) * off,
      a[1] + (b[1] - a[1]) * t + (r() - 0.5) * off,
      a[2] + (b[2] - a[2]) * t + (r() - 0.5) * off,
    ];
    out.push(...prev, ...p);
    prev = p;
  }
  return out;
}

/** The pale crystal shell round a frozen craft and the lightning round a shocked one. */
export class StunMarks {
  readonly group = new THREE.Group();
  private shells: THREE.Mesh[] = [];
  private sparks: THREE.LineSegments[] = [];
  private seed = 1;

  constructor() {
    const ice = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffe9c4').multiplyScalar(0.7),
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      wireframe: false,
      toneMapped: false,
    });
    const iceEdge = new THREE.LineBasicMaterial({
      color: new THREE.Color('#fff6e6'),
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shellGeo = new THREE.IcosahedronGeometry(6, 0);
    const edges = new THREE.EdgesGeometry(shellGeo);
    const zap = new THREE.LineBasicMaterial({
      color: new THREE.Color('#d8c8ff').multiplyScalar(1.6),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    for (let i = 0; i < STUN_POOL; i++) {
      const shell = new THREE.Mesh(shellGeo, ice);
      shell.add(new THREE.LineSegments(edges, iceEdge));
      shell.visible = false;
      this.shells.push(shell);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 3 * 8 * 2), 3));
      const spark = new THREE.LineSegments(g, zap);
      spark.frustumCulled = false;
      spark.visible = false;
      this.sparks.push(spark);
      this.group.add(shell, spark);
    }
  }

  private rand = () => {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  };

  update(crafts: Craft[], t: number) {
    let ice = 0;
    let zap = 0;
    for (const c of crafts) {
      if (!c.alive || c.stun <= 0) continue;
      if (c.stunKind === 'freeze' && ice < STUN_POOL) {
        const s = this.shells[ice++];
        s.visible = true;
        s.position.set(...c.pos);
        s.rotation.set(t * 0.3, t * 0.2 + c.id, 0);
        s.scale.setScalar(c.kind === 'sputnik' ? 0.7 : 1);
      } else if (c.stunKind === 'shock' && zap < STUN_POOL) {
        const s = this.sparks[zap++];
        s.visible = true;
        const pos = s.geometry.getAttribute('position') as THREE.BufferAttribute;
        const a = pos.array as Float32Array;
        a.fill(0);
        // Six short bolts of lightning crawling over the hull, new every frame.
        let k = 0;
        for (let i = 0; i < 6; i++) {
          const from: Vec3 = [
            c.pos[0] + (this.rand() - 0.5) * 8,
            c.pos[1] + (this.rand() - 0.5) * 6,
            c.pos[2] + (this.rand() - 0.5) * 8,
          ];
          const to: Vec3 = [
            c.pos[0] + (this.rand() - 0.5) * 12,
            c.pos[1] + (this.rand() - 0.5) * 9,
            c.pos[2] + (this.rand() - 0.5) * 12,
          ];
          for (const v of jagged(from, to, 4, 2.4, this.rand)) a[k++] = v;
        }
        pos.needsUpdate = true;
      }
    }
    for (let i = ice; i < STUN_POOL; i++) this.shells[i].visible = false;
    for (let i = zap; i < STUN_POOL; i++) this.sparks[i].visible = false;
  }

  /** Lightning round your own ship while your guns are jammed. */
  jam(at: Vec3, on: boolean) {
    const s = this.sparks[STUN_POOL - 1];
    if (!on) return;
    s.visible = true;
    const pos = s.geometry.getAttribute('position') as THREE.BufferAttribute;
    const a = pos.array as Float32Array;
    a.fill(0);
    let k = 0;
    for (let i = 0; i < 4; i++) {
      const from: Vec3 = [at[0] + (this.rand() - 0.5) * 6, at[1], at[2] + (this.rand() - 0.5) * 6];
      const to: Vec3 = [
        at[0] + (this.rand() - 0.5) * 8,
        at[1] + 2,
        at[2] + (this.rand() - 0.5) * 8,
      ];
      for (const v of jagged(from, to, 4, 1.6, this.rand)) a[k++] = v;
    }
    pos.needsUpdate = true;
  }
}

/* ── Chain arcs and the Shock ray ──────────────────────────── */

export const ARC_LIFE = 0.35;
const ARC_POOL = 8;

/** How a bolt of lightning is drawn: its colour, life, kinks, how wild, and how many strands. */
export interface ArcLook {
  colour: string;
  life: number;
  steps: number;
  amp: number;
  strands: number;
  /** Tight at the start, wild at the end (a ray from your nose). */
  taper?: boolean;
}

const CHAIN_LOOK: ArcLook = { colour: '#e0d4ff', life: ARC_LIFE, steps: 10, amp: 7, strands: 1 };

/** The Shock ray: three tangled strands, wilder, a quick hard flash (asked 2026-12-21: "an
 * electricity ray that can echo rebound to multiple enemies"). */
export const RAY_LOOK: ArcLook = {
  colour: '#efe4ff',
  life: 0.4,
  steps: 18,
  amp: 8,
  strands: 3,
  taper: true,
};

/** An end of an arc: a fixed point, or one that moves with the craft it holds on to. */
export type End = Vec3 | (() => Vec3);
const endAt = (e: End): Vec3 => (typeof e === 'function' ? e() : e);

/** Lightning jumping from one point to another: a chain shock's hops, or the Shock ray. */
export class Arcs {
  readonly group = new THREE.Group();
  private arcs: { line: THREE.LineSegments; age: number; from: End; to: End }[] = [];
  private seed = 7;
  readonly look: ArcLook;

  constructor(look: ArcLook = CHAIN_LOOK) {
    this.look = look;
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color(look.colour).multiplyScalar(look.strands > 1 ? 2.2 : 1.8),
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    for (let i = 0; i < ARC_POOL; i++) {
      const g = new THREE.BufferGeometry();
      g.setAttribute(
        'position',
        new THREE.BufferAttribute(new Float32Array(look.steps * 6 * look.strands), 3),
      );
      const line = new THREE.LineSegments(g, mat);
      line.frustumCulled = false;
      line.visible = false;
      this.group.add(line);
      this.arcs.push({ line, age: look.life, from: [0, 0, 0], to: [0, 0, 0] });
    }
  }

  add(from: End, to: End) {
    const a = this.arcs.find((x) => x.age >= this.look.life) ?? this.arcs[0];
    a.age = 0;
    a.from = from;
    a.to = to;
  }

  update(dt: number) {
    const r = () => {
      this.seed = (this.seed * 16807) % 2147483647;
      return this.seed / 2147483647;
    };
    const { life, steps, amp, strands, taper } = this.look;
    for (const a of this.arcs) {
      a.age += dt;
      a.line.visible = a.age < life;
      if (!a.line.visible) continue;
      const pos = a.line.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const from = endAt(a.from);
      const to = endAt(a.to);
      for (let k = 0; k < strands; k++)
        arr.set(jagged(from, to, steps, amp * (1 + 0.35 * k), r, taper), k * steps * 6);
      pos.needsUpdate = true;
    }
  }
}

/* ── Your shield ─────────────────────────────────────────── */

export const SHIELD_FLASH = 0.5;
/** How far the skin stands off the hull (a share of the ship's size). */
export const SHIELD_LIFT = 1.07;
/** The two looks he is choosing between: blue energy, or warm yellow energy. */
export const SHIELD_COLOURS = { blue: '#5fc4ff', warm: '#ffc056' } as const;
export type ShieldColour = keyof typeof SHIELD_COLOURS;

/**
 * Your shield (asked 2026-12-21: "a thin layer above my ship that kind of looks like the ship …
 * energy that receives when they hit me … I only see it when they hit me"): a thin skin of energy in
 * your ship's own shape, a little off the hull. Unseen until pirate fire lands; then it lights up,
 * brightest at its edges, with a ripple of light running over it, and fades. It flares red once
 * when it gives out.
 */
export class ShieldSkin {
  readonly group = new THREE.Group();
  private flash = 0;
  private broke = false;
  private target: THREE.Object3D | null = null;
  private colour: ShieldColour;
  readonly mat: THREE.ShaderMaterial;

  constructor(colour: ShieldColour = 'warm') {
    this.colour = colour;
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uColour: { value: new THREE.Color(SHIELD_COLOURS[colour]) },
        uAmount: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader: `varying vec3 vN; varying vec3 vView; varying vec3 vWorld;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vWorld = w.xyz;
          vN = normalize(mat3(modelMatrix) * normal);
          vView = normalize(cameraPosition - w.xyz);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `uniform vec3 uColour; uniform float uAmount; uniform float uTime;
        varying vec3 vN; varying vec3 vView; varying vec3 vWorld;
        void main() {
          float rim = pow(1.0 - abs(dot(normalize(vN), vView)), 1.3);
          float ripple = 0.55 + 0.45 * sin(dot(vWorld, vec3(1.3, 0.7, 1.9)) * 2.2 - uTime * 14.0);
          float a = uAmount * (0.35 + 1.4 * rim) * ripple;
          gl_FragColor = vec4(uColour * 2.6 * a, min(a, 1.0));
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    this.group.visible = false;
    this.group.matrixAutoUpdate = false;
  }

  /** Shape the skin on a ship: a copy of its meshes in the shield's light, a little larger. */
  wrap(ship: THREE.Object3D) {
    if (this.target === ship) return;
    this.target = ship;
    this.group.clear();
    ship.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(ship.matrixWorld).invert();
    // Not over the robot in an open ship: he moves, and the skin does not.
    const hull = (o: THREE.Object3D): THREE.Object3D[] =>
      o.name === 'driver' ? [] : [o, ...o.children.flatMap(hull)];
    for (const o of hull(ship)) {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.geometry?.attributes.normal) continue;
      // Only the hull's own solid parts: no glows, flames or other light.
      const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material;
      if (mat.blending === THREE.AdditiveBlending || mat.transparent) continue;
      const skin = new THREE.Mesh(m.geometry, this.mat);
      skin.matrixAutoUpdate = false;
      skin.matrix.multiplyMatrices(inv, m.matrixWorld);
      skin.userData.shieldSkin = true;
      this.group.add(skin);
    }
  }

  setColour(colour: ShieldColour) {
    this.colour = colour;
    this.mat.uniforms.uColour.value.set(SHIELD_COLOURS[colour]);
  }

  hit(broke: boolean) {
    this.flash = SHIELD_FLASH;
    this.broke = broke;
    this.mat.uniforms.uColour.value.set(broke ? '#ff4a2a' : SHIELD_COLOURS[this.colour]);
  }

  /** Follow your ship (its whole placing, so the skin sits on it); `share` is how full (0..1). */
  update(dt: number, ship: THREE.Object3D, share: number, t = 0) {
    this.wrap(ship);
    this.flash = Math.max(0, this.flash - dt);
    const u = this.flash / SHIELD_FLASH;
    this.group.visible = u > 0 && this.group.children.length > 0;
    ship.updateMatrixWorld();
    this.group.matrix
      .copy(ship.matrixWorld)
      .multiply(new THREE.Matrix4().makeScale(SHIELD_LIFT, SHIELD_LIFT, SHIELD_LIFT));
    this.group.matrixWorldNeedsUpdate = true;
    // Brighter the fuller it is: a strong shield rings out, a worn one only glimmers.
    this.mat.uniforms.uAmount.value = u * u * (this.broke ? 1.2 : 0.35 + 0.65 * share);
    this.mat.uniforms.uTime.value = t;
  }

  get amount(): number {
    return this.mat.uniforms.uAmount.value;
  }
}
