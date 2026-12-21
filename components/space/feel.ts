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

/** Which pool draws a bolt (missiles and heavy torpedoes are drawn as missiles, not here). */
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
  update(cam: THREE.Vector3, you: Craft, forward: Vec3, speedN: number) {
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

export const SONIC_LIFE = 0.6;

/** The sound barrier: a white ring bursting out round your ship and a vapour cone on the nose. */
export class SonicBoom {
  readonly group = new THREE.Group();
  private ring: THREE.Mesh;
  private cone: THREE.Mesh;
  age = SONIC_LIFE;

  constructor() {
    const mat = (c: string) =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(6, 0.09, 6, 96), mat('#fff4e0'));
    // The vapour cone opens backward from just ahead of the nose.
    this.cone = new THREE.Mesh(
      new THREE.ConeGeometry(5.5, 9, 40, 1, true).rotateX(-Math.PI / 2),
      mat('#f0ece4'),
    );
    this.cone.position.z = 3;
    this.group.add(this.ring, this.cone);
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
    const u = Math.min(1, this.age / SONIC_LIFE);
    this.group.position.copy(at);
    this.group.quaternion.copy(quat);
    // Thin as it grows: the tube keeps its width while the ring opens.
    this.ring.scale.set(1 + u * 9, 1 + u * 9, 1);
    // The ring stays behind as you fly on, so it looks left behind.
    this.ring.position.z = -u * 18;
    (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - u) ** 1.5;
    (this.cone.material as THREE.MeshBasicMaterial).opacity = 0.1 * Math.sin(Math.PI * u);
  }
}

/* ── Stasis: ice and lightning ─────────────────────────────── */

const STUN_POOL = 16;

/** Points of a jagged bolt of lightning between two points (as line-segment pairs). */
export function jagged(a: Vec3, b: Vec3, steps: number, amp: number, r: () => number): number[] {
  const out: number[] = [];
  let prev: Vec3 = a;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const off = i === steps ? 0 : amp;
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

/* ── Chain arcs ────────────────────────────────────────────── */

export const ARC_LIFE = 0.35;
const ARC_POOL = 8;

/** The chain shock jumping from one pirate to the next. */
export class Arcs {
  readonly group = new THREE.Group();
  private arcs: { line: THREE.LineSegments; age: number; from: Vec3; to: Vec3 }[] = [];
  private seed = 7;

  constructor() {
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#e0d4ff').multiplyScalar(1.8),
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    for (let i = 0; i < ARC_POOL; i++) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(10 * 6), 3));
      const line = new THREE.LineSegments(g, mat);
      line.frustumCulled = false;
      line.visible = false;
      this.group.add(line);
      this.arcs.push({ line, age: ARC_LIFE, from: [0, 0, 0], to: [0, 0, 0] });
    }
  }

  add(from: Vec3, to: Vec3) {
    const a = this.arcs.find((x) => x.age >= ARC_LIFE) ?? this.arcs[0];
    a.age = 0;
    a.from = from;
    a.to = to;
  }

  update(dt: number) {
    const r = () => {
      this.seed = (this.seed * 16807) % 2147483647;
      return this.seed / 2147483647;
    };
    for (const a of this.arcs) {
      a.age += dt;
      a.line.visible = a.age < ARC_LIFE;
      if (!a.line.visible) continue;
      const pos = a.line.geometry.getAttribute('position') as THREE.BufferAttribute;
      (pos.array as Float32Array).set(jagged(a.from, a.to, 10, 7, r));
      pos.needsUpdate = true;
    }
  }
}
